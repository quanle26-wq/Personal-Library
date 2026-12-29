
$ErrorActionPreference = 'Stop'
$artifact = Join-Path ([IO.Path]::GetTempPath()) ('personal-library-acceptance-' + [guid]::NewGuid().ToString('N'))
$null = New-Item -ItemType Directory -Path $artifact
Write-Host "ARTIFACTS=$artifact"
$browser = Start-Process -FilePath 'C:\Program Files\Google\Chrome\Application\chrome.exe' -ArgumentList @('--headless=new','--disable-gpu','--disable-software-rasterizer','--disable-extensions','--no-sandbox','--no-first-run','--remote-debugging-port=9356',('--user-data-dir="' + (Join-Path $artifact 'browser') + '"'),'about:blank') -WindowStyle Hidden -PassThru -RedirectStandardError (Join-Path $artifact 'browser.log')
$socket = [Net.WebSockets.ClientWebSocket]::new()
$script:sequence = 0
function Cdp($method, $parameters = @{}) {
    $script:sequence++
    $number = $script:sequence
    $msg = @{id=$number;method=$method;params=$parameters} | ConvertTo-Json -Depth 10 -Compress
    $socket.SendAsync([ArraySegment[byte]]::new([Text.Encoding]::UTF8.GetBytes($msg)),[Net.WebSockets.WebSocketMessageType]::Text,$true,$token.Token).GetAwaiter().GetResult() | Out-Null
    do {
        $stream = [IO.MemoryStream]::new()
        do {
            $buffer = [byte[]]::new(65536)
            $received = $socket.ReceiveAsync([ArraySegment[byte]]::new($buffer),$token.Token).GetAwaiter().GetResult()
            $stream.Write($buffer,0,$received.Count)
        } while (-not $received.EndOfMessage)
        $reply = [Text.Encoding]::UTF8.GetString($stream.ToArray()) | ConvertFrom-Json
        $stream.Dispose()
        if ($reply.method -eq 'Runtime.exceptionThrown') { Write-Host ($reply.params.exceptionDetails | ConvertTo-Json -Depth 5 -Compress) }
    } until ($reply.id -eq $number)
    if ($reply.error) { throw ($reply.error | ConvertTo-Json -Compress) }
    $reply.result
}
function Eval($code) {
    $result = Cdp 'Runtime.evaluate' @{expression=$code;awaitPromise=$true;returnByValue=$true}
    if ($result.exceptionDetails) { throw ($result.exceptionDetails | ConvertTo-Json -Depth 7 -Compress) }
    $result.result.value
}
function Viewport($width,$height,$mobile) {
    $null = Cdp 'Emulation.setDeviceMetricsOverride' @{width=$width;height=$height;deviceScaleFactor=1;mobile=$mobile}
}
function Screenshot($name) {
    $shot = Cdp 'Page.captureScreenshot' @{format='png';captureBeyondViewport=$false}
    [IO.File]::WriteAllBytes((Join-Path $artifact $name),[Convert]::FromBase64String($shot.data))
}
try {
    $port = Get-Random -Minimum 20000 -Maximum 45000
    $serverPath = Join-Path (Split-Path $PSScriptRoot) 'server.ps1'
    $testData = Join-Path $artifact 'du-lieu'
    $server = Start-Process powershell.exe -ArgumentList @('-NoProfile','-ExecutionPolicy','Bypass','-File',('"' + $serverPath + '"'),'-Port',$port,'-StorageDirectory',('"' + $testData + '"')) -WindowStyle Hidden -PassThru
    for ($i=0; $i -lt 8; $i++) {
        try { $target = Invoke-RestMethod -Uri 'http://127.0.0.1:9356/json/list' -TimeoutSec 1 | ForEach-Object { $_ | Where-Object type -eq 'page' | Select-Object -First 1 }; if ($target) { break } }
        catch { Start-Sleep -Milliseconds 350 }
    }
    if (-not $target) { throw 'Chrome did not start' }
    $token = [Threading.CancellationTokenSource]::new([TimeSpan]::FromSeconds(125))
    $socket.ConnectAsync([Uri] $target.webSocketDebuggerUrl,$token.Token).GetAwaiter().GetResult() | Out-Null

    $null=Cdp 'Runtime.enable'
    $null=Cdp 'Browser.setDownloadBehavior' @{behavior='allow';downloadPath=$artifact;eventsEnabled=$true}
    Viewport 1440 900 $false
    $fixture='<html lang="vi"><title>PDF kiểm thử</title><body><h1>Kiểm thử Personal Library</h1><p>Đây là PDF chứa nội dung để xác nhận tệp tải về khớp từng byte.</p></body></html>'
    $null=Cdp 'Page.navigate' @{url=('data:text/html;charset=utf-8,' + [uri]::EscapeDataString($fixture))}
    Start-Sleep -Milliseconds 500
    $pdf=Cdp 'Page.printToPDF' @{printBackground=$true}
    $sourcePdf=Join-Path $artifact 'pdf-goc-kiem-thu.pdf'
    [IO.File]::WriteAllBytes($sourcePdf,[Convert]::FromBase64String($pdf.data))
    $null=Cdp 'Page.navigate' @{url="http://127.0.0.1:$port/#tu-sach"}
    Start-Sleep -Seconds 1
    $null=Eval ('window.fixturePdf=' + ($pdf.data|ConvertTo-Json -Compress))
    Eval @'
(async()=>{
  const results=[];
  const $=s=>document.querySelector(s);
  const click=s=>{const el=$(s);if(!el)throw new Error("Thiếu điều khiển "+s);el.click();};
  const set=(s,v)=>{const el=$(s);if(!el)throw new Error("Thiếu trường "+s);el.value=v;el.dispatchEvent(new Event("change",{bubbles:true}));};
  const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  const until=async(p,message="Hết thời gian chờ")=>{for(let i=0;i<150;i++){if(p())return;await wait(60);}throw new Error(message);};
  const check=(value,label)=>{if(!value)throw new Error(label+" ["+($('.dialog-error:not([hidden]),#auth-error:not([hidden])')?.textContent??"")+"]");results.push(label);};
  const route=async(name,selector)=>{location.hash=name;await until(()=>page===name&&!$("#dialog").open&&!!$(selector),name);};
  const sign=async(name,pwd,confirm=pwd)=>{set("#auth-username",name);set("#auth-form [name=password]",pwd);if($("#auth-form [name=confirm]"))set("#auth-form [name=confirm]",confirm);click("#auth-form button[type=submit]");await until(()=>!authPending,"Đợi đăng nhập");};
  const signOutUi=async()=>{click('[data-action=sign-out]');await until(()=>!authPending&&account===null,"Đợi đăng xuất");};
  const save=async(form)=>{const submit=$(form+" button[type=submit]");if(!submit)throw new Error("Thiếu nút lưu "+form);submit.click();await until(()=>!saving&&!submit.disabled,"Đợi lưu "+form);};
  const openBook=id=>click('.book-title button[data-id="'+id+'"]');
  const editBook=id=>{openBook(id);click('dialog [data-action=edit-book]');};
  const close=()=>click('dialog [data-action=close]');
  const attach=(selector,file)=>{const input=$(selector);const transfer=new DataTransfer();transfer.items.add(file);input.files=transfer.files;input.dispatchEvent(new Event("change",{bubbles:true}));};
  const pdfFile=name=>new File([Uint8Array.from(atob(window.fixturePdf),c=>c.charCodeAt(0))],name,{type:"application/pdf"});
  const image=async(type,color)=>{
    const canvas=document.createElement("canvas");canvas.width=140;canvas.height=210;const ctx=canvas.getContext("2d");
    ctx.fillStyle=color;ctx.fillRect(0,0,140,210);ctx.fillStyle="white";ctx.font="16px serif";ctx.fillText("Bìa thử",24,43);
    return new Promise(resolve=>canvas.toBlob(resolve,type));
  };
  const confirm=async()=>save("#confirm-form");
  await until(()=>!!$('[data-action=auth-register]'));
  check(!$("#auth-form"),"Màn hình chọn người dùng");
  const ownerPassword="synthetic-acceptance-owner!";
  const seed=await authRequest("register",{username:"nghiemthu.owner",password:ownerPassword});
  check(seed.ok,"Khởi tạo dữ liệu tương thích tài khoản cũ trong thư mục thử");
  await startApp();
  check(account?.owner&&data.books.length===8&&data.loans.length===3,"Tủ cũ có dữ liệu mẫu");
  const ownerId=account.id;
  const initialBooks=data.books.length;
  click('.page-heading [data-action=new-book]');
  set('#book-form [name=title]','Thư viện Alpha');
  set('#book-form [name=author]','Tác giả nghiệm thu');
  set('#book-form [name=genre]','Kỹ năng');
  set('#book-form [name=location]','Kệ kiểm thử');
  const cover=await image("image/png","#2b6753");
  attach('#book-form [name=coverFile]',new File([cover],"Bìa vật lý.png",{type:cover.type}));
  await until(()=>$("#book-cover-preview").naturalWidth>0,"Ảnh xem trước");
  await save("#book-form");
  const physicalId=data.books.find(book=>book.title==="Thư viện Alpha")?.id;
  check(physicalId&&data.books.length===initialBooks+1&&bookById(physicalId).cover,"Sách: thêm bản cứng kèm ảnh bìa");
  const firstCover=bookById(physicalId).cover;
  const coverRes=await fetch(coverUrl(firstCover));
  check(coverRes.ok&&coverRes.headers.get("content-type")==="image/png"&&(await coverRes.arrayBuffer()).byteLength===cover.size,"Ảnh bìa: JPEG/PNG được lấy theo tài khoản");
  editBook(physicalId);
  set('#book-form [name=status]','reading');
  set('#book-form [name=progress]','42');
  set('#book-form [name=notes]','Ghi chú kiểm thử');
  await save("#book-form");
  check(bookById(physicalId).progress===42&&bookById(physicalId).notes==="Ghi chú kiểm thử"&&bookById(physicalId).cover.id===firstCover.id,"Sách: sửa thông tin, ghi chú và tiến độ đọc");
  set('#global-search','thu vien alpha');
  $("#global-search").dispatchEvent(new Event("input",{bubbles:true}));
  check($$(".book-card").length===1&&$(".book-title").textContent.includes("Thư viện Alpha"),"Tra cứu: tìm kiếm không dấu");
  click('[data-action=filter][data-id=reading]');
  set('#filter-format','physical');
  check($$(".book-card").length===1,"Tra cứu: áp dụng cùng lúc bộ lọc loại và trạng thái");
  click('[data-action=view][data-id=list]');
  check(!!$('.list-view'),"Tra cứu: chuyển danh sách");
  click('[data-action=view][data-id=grid]');
  set('#global-search','');
  $("#global-search").dispatchEvent(new Event("input",{bubbles:true}));
  click('[data-action=filter][data-id=all]');
  set('#filter-format','all');
  editBook(physicalId);
  const jpeg=await image("image/jpeg","#785546");
  attach('#book-form [name=coverFile]',new File([jpeg],"Bìa thay.jpg",{type:jpeg.type}));
  await save("#book-form");
  const changedCover=bookById(physicalId).cover;
  check(changedCover.id!==firstCover.id&&(await fetch(coverUrl(firstCover))).status===404&&(await fetch(coverUrl(changedCover))).headers.get("content-type")==="image/jpeg","Ảnh bìa: thay ảnh và dọn tệp cũ");
  editBook(physicalId);
  $("[name=removeCover]").checked=true;
  $("[name=removeCover]").dispatchEvent(new Event("change",{bubbles:true}));
  await save("#book-form");
  check(bookById(physicalId).cover===null&&(await fetch(coverUrl(changedCover))).status===404,"Ảnh bìa: gỡ ảnh riêng");
  openBook(physicalId);
  click('[data-action=new-loan]');
  set('#loan-form [name=borrower]','Người mượn kiểm thử');
  set('#loan-form [name=borrowedOn]',dateAtOffset(-5));
  set('#loan-form [name=dueOn]',dateAtOffset(-6));
  await save("#loan-form");
  check(!!$('#loan-form .dialog-error:not([hidden])')&&!currentLoan(physicalId),"Mượn trả: từ chối hạn trả trước ngày mượn");
  set('#loan-form [name=dueOn]',dateAtOffset(-1));
  await save("#loan-form");
  const loan=currentLoan(physicalId);
  check(loan?.borrower==="Người mượn kiểm thử","Mượn trả: ghi nhận lượt mượn");
  openBook(physicalId);
  check(!$('dialog [data-action=new-loan]')&&!$('dialog [data-action=delete-book]'),"Mượn trả: giữ sách trong tủ khi đang cho mượn");
  close();
  await route("muon-tra",".page-heading");
  click('[data-action=loan-filter][data-id=overdue]');
  check($$(".data-table tbody tr").some(tr=>tr.textContent.includes("Người mượn kiểm thử")&&tr.textContent.includes("Quá hạn")),"Mượn trả: lọc lượt quá hạn");
  click('[data-action=return-loan][data-id="'+loan.id+'"]');
  await save("#return-form");
  check(!currentLoan(physicalId)&&data.loans.find(l=>l.id===loan.id)?.returnedOn,"Mượn trả: nhận lại sách");
  await route("tu-sach","#collection");
  openBook(physicalId);
  click('dialog [data-action=delete-book]');
  await confirm();
  check(!bookById(physicalId)&&!!data.loans.find(l=>l.id===loan.id),"Sách: xóa sách đã trả và giữ lịch sử");
  click('.page-heading [data-action=new-book]');
  set('#book-form [name=title]','Tiểu thuyết nghiệm thu');
  set('#book-form [name=author]','Tác giả mẫu');
  set('#book-form [name=genre]','Tiểu thuyết');
  set('#book-form [name=format]','digital');
  const webp=await image("image/webp","#79465c");
  attach('#book-form [name=coverFile]',new File([webp],"Bìa tiểu thuyết.webp",{type:webp.type}));
  attach('#book-form [name=bookFile]',pdfFile('Cả cuốn nghiệm thu.pdf'));
  await save("#book-form");
  const digitalId=data.books.find(b=>b.title==="Tiểu thuyết nghiệm thu")?.id;
  const ebook=()=>bookById(digitalId);
  check(ebook()?.cover&&ebook().attachment&&ebook().format==="digital","Bản mềm: lưu cả ảnh bìa và PDF trong một lần");
  openBook(digitalId);
  click('[data-action=new-chapter]');
  set('#chapter-form [name=title]','Mở đầu');
  attach('#chapter-form [name=bookFile]',pdfFile('Chương nghiệm thu.pdf'));
  await save("#chapter-form");
  const firstChapter=ebook().chapters[0];
  click('[data-action=new-chapter]');
  set('#chapter-form [name=title]','Kết');
  await save("#chapter-form");
  click('[data-action=chapter-up][data-id="'+ebook().chapters[1].id+'"]');
  await until(()=>!saving);
  check(ebook().chapters[0].title==="Kết"&&ebook().chapters[1].id===firstChapter.id,"Chương: thêm và đổi thứ tự");
  click('[data-action=read-book]');
  await until(()=>!!$(".reader canvas")&&!saving && ebook().progress===100,"Lưu vị trí trang PDF");
  check(ebook().bookmark?.page===1 && ebook().status==="done","Trình đọc: lưu trang và cập nhật trạng thái");
  close();
  openBook(digitalId);
  const downloadBook=$('[data-action=download-book]');
  const downloadPart=$('[data-action=download-chapter][data-id="'+firstChapter.id+'"]');
  downloadBook.click();await until(()=>!downloadBook.disabled,"Tải PDF cả cuốn");
  downloadPart.click();await until(()=>!downloadPart.disabled,"Tải PDF chương");
  check(!$("#toast").textContent.includes("gián đoạn"),"Tải PDF: hoàn tất cả cuốn và chương");
  close();
  await route("thong-ke",".report-grid");
  check($(".report-grid").textContent.includes("Sách theo loại")&&reportData().formatsCount.digital===1,"Thống kê: số liệu có bản mềm và trạng thái đọc");
  click('[data-action=export-csv]');
  let printInvoked=false;
  const actualPrint=window.print;
  window.print=()=>{printInvoked=true;};
  click('[data-action=print-report]');
  window.print=actualPrint;
  check(printInvoked,"Thống kê: nút in gọi chế độ in");
  const backup=JSON.stringify(data);
  await route("cai-dat",".settings-grid");
  click('[data-action=export-json]');
  attach('#import-file',new File(["{sai"],"sai.json",{type:"application/json"}));
  await until(()=>$("#toast").textContent.includes("JSON"));
  check(!$("#dialog").open&&ebook().chapters.length===2,"Sao lưu: từ chối JSON lỗi");
  await route("tu-sach","#collection");
  editBook(digitalId);
  set('#book-form [name=notes]','Dữ liệu sẽ được khôi phục');
  await save("#book-form");
  await route("cai-dat",".settings-grid");
  attach('#import-file',new File([backup],"ban-sao.json",{type:"application/json"}));
  await until(()=>!!$("#confirm-form"),"Mở xác nhận phục hồi");
  await confirm();
  check(ebook().notes===""&&ebook().chapters.length===2&&(await fetch(coverUrl(ebook().cover))).ok,"Sao lưu: khôi phục danh mục và giữ tệp đã lưu trên máy");
  const sharedCover=coverUrl(ebook().cover);
  const libraryContents=await fetch("/api/library",{headers:{"X-Library-Account":ownerId}});
  const oldRevision=libraryContents.headers.get("ETag");
  const candidate=await libraryContents.json();
  const rejected=await fetch("/api/library",{method:"PUT",headers:{"Content-Type":"application/json","X-Library-Account":ownerId,"If-Match":'"revision-cu"'},body:JSON.stringify(candidate)});
  check(rejected.status===412&&(await fetch("/api/library",{headers:{"X-Library-Account":ownerId}})).headers.get("ETag")===oldRevision,"Lưu trữ: từ chối ghi đè bằng phiên bản cũ");
  await signOutUi();
  check((await fetch(sharedCover)).status===401,"Tài khoản: phiên hết hiệu lực sau đăng xuất");
  click('[data-action=auth-register]');
  set("#auth-username","Người dùng thử");
  click("#auth-form button[type=submit]");
  await until(()=>!authPending && !!$('[data-action=select-profile]'));
  check(!account,"Tạo người dùng quay lại danh sách");
  click('[data-action=select-profile]');
  await until(()=>!authPending && !!account);
  check(account?.username==="Người dùng thử"&&data.books.length===0&&(await fetch(sharedCover)).status===401,"Tài khoản: hai tủ sách tách biệt");
  await signOutUi();
  click('[data-action=auth-login]');
  click('[data-action=choose-legacy]');
  await sign("nghiemthu.owner","synthetic-wrong-password!");
  check(account===null&&$("#auth-error").textContent.includes("chưa đúng"),"Tài khoản: từ chối mật khẩu sai");
  await sign("nghiemthu.owner",ownerPassword);
  check(ebook()?.chapters[0].title==="Kết"&&(await fetch(sharedCover)).ok,"Lưu trữ: dữ liệu còn sau khi đăng nhập lại");
  await route("thong-ke",".report-grid");
  return results;
})()
'@
    $report=Cdp 'Page.printToPDF' @{printBackground=$true;paperWidth=8.27;paperHeight=11.69}
    $reportBytes=[Convert]::FromBase64String($report.data)
    if($reportBytes.Length -le 1024){throw 'PDF in báo cáo bị rỗng'}
    [IO.File]::WriteAllBytes((Join-Path $artifact 'ban-in-kiem-thu.pdf'),$reportBytes)
    'PASS in báo cáo thành PDF có dữ liệu'
    $expected=(Get-FileHash -LiteralPath $sourcePdf -Algorithm SHA256).Hash
    foreach($name in @('Cả cuốn nghiệm thu.pdf','Chương nghiệm thu.pdf')){
        $path=Join-Path $artifact $name
        if(-not(Test-Path -LiteralPath $path) -or (Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash -ne $expected){
            throw "PDF tải xuống khác nguồn: $name"
        }
    }
    'PASS PDF cả cuốn và từng chương khớp mã SHA-256'
    $csv=Get-ChildItem -LiteralPath $artifact -Filter '*.csv' -File | Select-Object -First 1
    $json=Get-ChildItem -LiteralPath $artifact -Filter 'personal-library-*.json' -File | Select-Object -First 1
    $csvRecords=@(Import-Csv -LiteralPath $csv.FullName)
    $backup=Get-Content -LiteralPath $json.FullName -Raw -Encoding UTF8|ConvertFrom-Json
    $novel=$backup.books|Where-Object title -eq 'Tiểu thuyết nghiệm thu'
    if(-not($csvRecords | Where-Object { $_.'Chỉ mục' -eq 'Bản mềm' -and $_.'Số lượng' -eq '1' }) -or $backup.version -ne 1 -or $novel.chapters.Count -ne 2 -or -not $novel.cover){
        throw 'Nội dung CSV hoặc JSON tải xuống sai'
    }
    'PASS nội dung CSV thống kê và JSON sao lưu tải xuống'
    $null=Eval 'location.hash="tu-sach"'
    Start-Sleep -Milliseconds 250
    foreach($width in @(390,320)) {
        Viewport $width 844 $true
        if(-not(Eval 'document.documentElement.scrollWidth<=innerWidth && document.querySelectorAll(".book-card").length>=8')){throw "Giao diện tràn chiều ngang ở $width px"}
        "PASS giao diện $width px"
    }
} finally {
    if ($server -and -not $server.HasExited) { Stop-Process -Id $server.Id }
    $socket.Dispose()
    if(-not $browser.HasExited){Stop-Process -Id $browser.Id}
}

