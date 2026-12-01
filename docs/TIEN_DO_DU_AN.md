# TIẾN ĐỘ DỰ ÁN PERSONAL LIBRARY

| Giai đoạn | Mục tiêu | Kết quả có trong bộ ZIP | Học phần |
|---|---|---|---|
| Tuần 1 | Trang Web tĩnh, thiết kế giao diện, responsive | `cac_phien_ban/01_Tuan_1_HTML_CSS/` (index/add-book/style/assets/README/docs) | HTML, CSS, Flexbox, Grid, Git, Live Server |
| Tuần 2 | Giao diện động, CRUD, tìm kiếm/lọc, lưu cục bộ | `cac_phien_ban/02_Tuan_2_JavaScript/` (thư mục js, tests, docs) | JS, DOM, Array/Object, event, JSON, localStorage |
| Điều chỉnh nghiệp vụ | Cùng đầu sách có thể có bản giấy và eBook, quản lý mượn–trả | `cac_phien_ban/02b_Folio_Hybrid/` | Phân tích dữ liệu đầu sách/bản sao, mượn/trả |
| V3 hiện tại | Giao diện tích hợp, xuất/khôi phục JSON, trang kiến thức đã học | **`index.html`** và `cac_phien_ban/03_Personal_Library_V3/` | Tái cấu trúc nghiệp vụ, backup dữ liệu, responsive |
| Tuần 3 (kế hoạch) | Học React và chuyển giao diện sang component | **Chưa triển khai** | JSX, Component, Props, State, Hooks |
| Giai đoạn tiếp (kế hoạch) | REST API, CSDL, đăng nhập/đồng bộ | **Chưa triển khai** | Spring Boot, PostgreSQL, Security |

## Báo cáo và bằng chứng

- `bao_cao/Bao_cao_tien_do_Tuan_1.docx` và `.pdf`: báo cáo tiến độ tuần 1 đã được soạn.
- `bao_cao/Bao_cao_phan_tich_thiet_ke_de_tai.docx` và `.pdf`: tài liệu phân tích thiết kế ứng dụng.
- `cac_phien_ban/02_Tuan_2_JavaScript/docs/BAO_CAO_TIEN_DO_TUAN_2.md`: bản nội dung tiến độ tuần 2.
- `tai_lieu/Tong_ket_kien_thuc_Tuan_1_2.md`: tổng hợp lý thuyết và phần đã áp dụng.
- `hinh_anh/`: ảnh các giao diện.
- `mau_tham_khao/`: PDF mẫu được người dùng cung cấp, **không phải sản phẩm của dự án**.

## Bước thực hành tiếp theo

1. Chạy thử bản V3 trong `index.html` và tự kiểm tra chức năng bằng `CHECKLIST_KIEM_THU.md`.
2. Sao lưu/khôi phục thử một tệp JSON dữ liệu mẫu, hiểu vì sao không tự đồng bộ giữa Chrome và GitHub Pages.
3. Trên repository hiện có: cập nhật README, HTML, kiểm tra GitHub Pages.
4. Học React qua việc tách Sidebar, Dashboard, BookList, BookCard, BookForm và BookDetail.
5. Sau React mới xây dựng API Spring Boot và cơ sở dữ liệu PostgreSQL.
