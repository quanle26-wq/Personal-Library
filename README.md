# Personal Library

Ứng dụng web tiếng Việt để quản lý một tủ sách cá nhân, theo dõi tiến độ đọc và ghi nhận việc cho bạn bè mượn sách.

## Cài đặt và khởi chạy trên Windows

1. Giải nén toàn bộ thư mục dự án nếu nhận qua tệp nén. Giữ nguyên thư mục `assets` cạnh `index.html`.
2. Nhấp đúp vào `KhoiDong.cmd`. Ứng dụng mở tại [127.0.0.1:8765](http://127.0.0.1:8765/).
3. Chọn **Tạo người dùng**, nhập tên (ví dụ **Quan Le**) rồi bấm tạo. Khi danh sách hiện lại, chọn **Quan Le** để mở tủ sách riêng. Hồ sơ mới chỉ cần tên. Tài khoản có mật khẩu từ bản cũ mở qua **Mở tài khoản cũ**.
4. Giữ cửa sổ máy chủ mở khi sử dụng. Nhấn `Ctrl+C` trong cửa sổ đó để dừng.

[Trang dự án](https://quanle26-wq.github.io/Personal-Library/) cung cấp liên kết tải bản Windows. Ứng dụng sử dụng Windows PowerShell và trình duyệt hiện đại như Chrome hoặc Edge. Ảnh và mã nguồn được đóng gói cùng dự án nên có thể chạy ngoại tuyến.

Khi mở bằng Live Server của VS Code, trang xem trước sẽ chuyển sang đúng địa chỉ nếu máy chủ Personal Library đang mở. Nếu đã lưu dữ liệu trong bản cũ ở địa chỉ xem trước, dùng nút **Tải bản sao dữ liệu cũ**, sau đó khôi phục tệp trong **Cài đặt** tại địa chỉ chính thức.

Có thể dùng lệnh sau trong PowerShell tại thư mục dự án.

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\server.ps1 -OpenBrowser
```

Tùy chọn bỏ qua chính sách thực thi chỉ áp dụng cho tiến trình PowerShell này. Nếu cổng 8765 đã được ứng dụng sử dụng, mở lại địa chỉ trên. Trong trường hợp một chương trình khác chiếm cổng, có thể chạy với `-Port 8766`. Các phiên chạy từ cùng thư mục dự án dùng chung dữ liệu mặc định. Có thể đặt thư mục riêng bằng tham số `-StorageDirectory`.

## Sử dụng

| Màn hình | Thao tác |
| --- | --- |
| Tổng quan | Xem số lượng sách theo trạng thái và truy cập nhanh bộ sưu tập. |
| Tủ sách | Thêm, sửa, xóa sách. Chọn **Bản cứng** hoặc **Bản mềm** và tùy chọn thêm ảnh bìa. Tìm bằng tên, tác giả hoặc thể loại, lọc theo loại sách và trạng thái đọc. |
| Mượn trả | Ghi nhận người mượn, ngày mượn và hạn trả. Xác nhận ngày trả hoặc lọc danh sách quá hạn. |
| Thống kê | Xem số lượng bản cứng, bản mềm, thể loại, tiến độ đọc và mượn trả. Xuất bảng tổng hợp CSV hoặc in báo cáo. |
| Cài đặt | Tải hoặc khôi phục bản sao lưu JSON. Dùng **Tạo tủ sách trống** để xóa bộ dữ liệu hiện tại sau khi xác nhận. |

## Dữ liệu trên máy

Tài khoản, sách và lịch sử mượn trả được lưu trong `du-lieu` cạnh KhoiDong.cmd. Mỗi tài khoản ứng dụng có một tủ sách riêng. Phiên đăng nhập kết thúc khi máy chủ khởi động lại hoặc sau tối đa 12 giờ.

Hồ sơ mới bắt đầu với tủ trống. Với tài khoản chủ sở hữu từ bản cũ, ứng dụng có thể tiếp nhận tủ đã lưu trước đây. Trong mục **Mở tài khoản cũ**, chọn tên rồi nhập mật khẩu của tài khoản đó.

Sách đã có trước khi bổ sung phân loại được hiển thị là **Bản cứng**. Để lưu bản mềm, vào **Thêm sách** hoặc **Chỉnh sửa**, chọn **Bản mềm** rồi chọn tệp. Hỗ trợ PDF, EPUB, MOBI, AZW3, DOCX và TXT, tối đa 50 MB mỗi tệp. Mở chi tiết sách để tải tệp về. Tệp được lưu trong `du-lieu\tep-sach`, theo tài khoản.

Với bản mềm PDF hoặc TXT, chọn **Đọc ngay** ở tệp cả cuốn hoặc **Đọc chương**. Trình đọc tự lưu trang vừa hiển thị và phần trăm vị trí đã tới. Với sách chia chương, mỗi chương chiếm một phần bằng nhau. Mở trang cuối của cả cuốn hoặc chương cuối sẽ đánh dấu **Đã đọc**. Đọc lại trang trước giữ nguyên mức tiến độ cao nhất. Mở lại cùng tệp sẽ trở về trang đánh dấu gần nhất. Các tệp tải xuống và đọc bằng phần mềm khác vẫn dùng tiến độ nhập tay.

Để thêm chương, mở chi tiết một sách **Bản mềm**, chọn **Thêm chương**, nhập tên và chọn tệp chương rồi bấm **Lưu chương**. Mỗi chương có một tệp tùy chọn, dùng cùng định dạng và giới hạn như tệp cả cuốn. Dùng các nút mũi tên để đổi thứ tự và nút chỉnh sửa để thay tệp hoặc xóa chương. Bản sao lưu JSON giữ danh sách và thứ tự chương. Sao chép thư mục dữ liệu để sao lưu cả nội dung tệp.

Chọn **Ảnh bìa** khi thêm hoặc chỉnh sửa sách để xem trước một ảnh JPG, PNG hoặc WebP tối đa 5 MB. Bạn có thể thay ảnh hoặc chọn **Gỡ ảnh bìa hiện tại** để trở lại bìa mặc định. Ảnh riêng được lưu theo tài khoản trong `du-lieu\bia-sach` và được sao lưu khi sao chép toàn bộ thư mục dữ liệu.

Riêng tài khoản chủ sở hữu của cơ chế cũ hiển thị 8 sách và 3 lượt mượn mẫu nếu chưa có dữ liệu. Bản sao lưu JSON trong **Cài đặt** chứa danh mục và lịch sử mượn trả. Để sao lưu cả tệp bản mềm, dừng ứng dụng rồi sao chép toàn bộ thư mục `du-lieu`.

Đối với tài khoản từ phiên bản cũ, mật khẩu được lưu dưới dạng mã băm PBKDF2-HMAC-SHA256 với salt ngẫu nhiên cho từng tài khoản. [Hướng dẫn lưu mật khẩu của OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)

## Cấu trúc dự án

| Tệp | Vai trò |
| --- | --- |
| `index.html` | Khung giao diện và điều hướng. |
| `styles.css` | Bố cục thích ứng, ảnh bìa và định dạng in. |
| `app.js` | Nghiệp vụ, dữ liệu mẫu, hiển thị và báo cáo. |
| `assets/` | Hai ảnh minh họa và trình kết xuất PDF.js đóng gói trong `pdfjs/`, kèm giấy phép. |
| `KhoiDong.cmd`, `server.ps1` | Khởi chạy máy chủ HTTP cục bộ và đọc, ghi tệp dữ liệu. |
| `auth.ps1` | Đăng ký, xác thực, quản lý phiên và đăng xuất. |
| `du-lieu` | Hồ sơ tài khoản và các tệp tủ sách trên máy. |
| [Hướng dẫn vận hành](Huong-dan-Personal-Library.docx) | Quy trình sử dụng, cấu trúc dữ liệu, cơ chế lưu và khôi phục. |
| `tests/` | Các kịch bản kiểm thử giao diện bằng Chrome. |

[Quy trình, quy tắc và bài học từ phần mềm](Quy-trinh-quy-tac-va-bai-hoc.docx)

Chạy `powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\tests\acceptance.ps1` để kiểm tra bằng Chrome trên Windows. Kịch bản tạo máy chủ, thư mục dữ liệu và hồ sơ trình duyệt thử riêng trong thư mục tạm.

## Nguồn minh họa

Ảnh `assets/ke-sach.png` và `assets/bia-sach.png` được tạo bằng công cụ ImageGen tích hợp. Ảnh bìa được dùng để minh họa dữ liệu mẫu.

<details>
<summary>Lời nhắc tạo ảnh</summary>

**Kệ sách**

> Project asset for a warm Vietnamese personal library dashboard. Generate one ultra-wide 3:2 raster editorial illustration that will sit inside the RIGHT 48% of an earthy green banner. Moody still life of neat standing and stacked hardcover books on a shelf with a lightly arching branch of eucalyptus on the upper right, subtle tabletop plane. Vintage woodblock ink illustration, chalk etched linework, mostly muted moss green, pale sage and understated antique gold on almost flat deep pine green (#233b32), organic ink texture. Right-oriented composition with the most interesting details on the right half. The leftmost 15 percent is plain solid deep pine green so it can blend into a text panel. A few tight motifs, strong elegant recognizable book shapes. No text or letters, no border, no mockup, no typography. Landscape.

**Bộ ảnh bìa**

> Generate one single rectangular illustration contact sheet as a precise four-column by two-row edge-to-edge grid of eight equal-size portrait book-cover paintings. Entire canvas aspect ratio 4:3. Every cell has its own solid color background and art entirely within the cell, no gutters, no frames, no book mockups, no typography or text anywhere. Exact grid lines at x=25%, 50%, 75% and y=50%. Top left mustard-ochre field with a camel and a small wanderer on dunes; next deep dark blue with a glistening moon, tiny planet and a child silhouette, next soft ivory with red-orange abstract stacked circles and paper grain; next pine green with one narrow tree-lined mountain path. Bottom row, left terracotta with an old schoolhouse; next dark burgundy with an ink silhouette of a river and boat; next muted cyan gradient with an art-deco ocean wave; last purple-black with branches framing a yellow lantern. Refined classic publishing fronts with grainy screen print detail. Crucial: upper 32% of each cell has quiet space for live HTML lettering applied later. Full-bleed images and exact cell boundaries. No words, watermarks, text or logo.

</details>
