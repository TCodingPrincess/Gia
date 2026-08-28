# Gia Dashboard — Chi phí sản xuất

Dashboard xem chi phí sản xuất linh kiện nhựa, đọc trực tiếp từ sheet dữ liệu thô "Model SBS"
trong file Excel gốc (tự tính KPI/biểu đồ bằng code, không đọc số đã tổng hợp sẵn), đồng bộ qua
Google Drive, có đăng nhập Admin/Viewer và khu vực quản trị.

## 1. Chạy ở máy local

```bash
npm install
cp .env.example .env.local   # rồi điền các biến bên dưới
npm run dev
```

Mở http://localhost:3000 — chưa đăng nhập sẽ tự chuyển tới `/login`.

Biến bắt buộc trong `.env.local`:

- `SESSION_SECRET` — chuỗi ngẫu nhiên ≥ 16 ký tự (`openssl rand -hex 32`).
- `ADMIN_PASSWORD`, `VIEWER_PASSWORD` — mật khẩu đăng nhập cho 2 loại tài khoản.

Không có `GOOGLE_DRIVE_FILE_ID`/`GOOGLE_SERVICE_ACCOUNT_JSON` thì dashboard vẫn chạy bình
thường, chỉ là dùng dữ liệu dự phòng đóng gói sẵn (`data/fallback-snapshot.json`) và hiện banner
"FALLBACK".

## 2. Cách hoạt động của việc đọc dữ liệu (Phần quan trọng)

- Sheet nguồn: **"Model SBS"** (mỗi dòng = 1 linh kiện). Toàn bộ KPI, biểu đồ, bảng đều được
  tính lại từ các cột thô của sheet này bằng code (`lib/aggregate.ts`) — không đọc số đã tổng hợp
  sẵn ở sheet "TH Chi phí" hay "Định mức".
- Việc tìm cột dựa vào **tên tiêu đề** (`lib/excelParser.ts`), không dựa vào toạ độ dòng/cột cố
  định — bạn có thể chèn/xoá dòng hoặc thêm cột mới mà không làm hỏng dashboard, miễn tên cột
  quen thuộc (vd "Tên chi tiết", "Vật liệu", "Máy ép"...) không đổi.
- Trước khi dùng, dữ liệu được kiểm tra bất thường: thiếu cột bắt buộc, dòng tiêu đề lẫn vào dữ
  liệu, sản lượng/giá trị âm hoặc rỗng, chênh lệch giữa tổng 4 cấu phần chi phí và "Giá chi
  tiết"... Lỗi nặng (thiếu cột, không có dòng nào hợp lệ) sẽ khiến cả file bị từ chối và dashboard
  tự chuyển sang dữ liệu dự phòng thay vì hiển thị số sai. Lỗi nhẹ ở từng dòng chỉ bỏ qua dòng đó
  và hiện cảnh báo.
- Nếu bạn đổi cấu trúc sheet nhiều (đổi hẳn tên cột, gộp/tách sheet...), hãy chạy lại:
  ```bash
  node --experimental-strip-types scripts/generate-fallback-snapshot.mts <đường-dẫn-file.xlsx>
  ```
  để cập nhật bản dữ liệu dự phòng theo cấu trúc mới.

## 3. Thiết lập đồng bộ qua Google Drive (để bản public tự cập nhật)

Vì bản deploy public chạy trên máy chủ cloud, không thể tự "theo dõi" file Excel nằm trên ổ đĩa
máy tính cá nhân của bạn — cần đưa file lên Google Drive rồi cho server đọc qua Drive API.

1. Vào https://console.cloud.google.com → tạo project mới (hoặc dùng project có sẵn).
2. Vào **APIs & Services → Library**, bật **Google Drive API**.
3. Vào **APIs & Services → Credentials → Create Credentials → Service Account**. Đặt tên bất kỳ,
   không cần cấp quyền project gì thêm.
4. Mở service account vừa tạo → tab **Keys → Add Key → Create new key → JSON**. File JSON tải về
   chính là giá trị cho `GOOGLE_SERVICE_ACCOUNT_JSON` — dán nguyên nội dung (một dòng) hoặc
   base64-encode trước (`base64 -w0 key.json`) rồi dán.
5. Copy địa chỉ email của service account (dạng `xxx@xxx.iam.gserviceaccount.com`, có trong file
   JSON, trường `client_email`).
6. Trên Google Drive, mở file Excel gốc → **Share** → dán email service account ở bước 5, quyền
   **Viewer** là đủ (server chỉ cần đọc).
7. Lấy `GOOGLE_DRIVE_FILE_ID`: mở file trên Drive, copy đoạn ID trong URL
   `https://docs.google.com/spreadsheets/d/<FILE_ID>/edit` (nếu bạn giữ nguyên file `.xlsx`, đây
   là link mở bằng Google Sheets viewer hoặc file gốc trên Drive — ID nằm ở cùng vị trí trên URL).
8. Set 2 biến này trong `.env.local` (và trên Vercel), khởi động lại server. Trang **/admin** sẽ
   hiện chấm xanh "Google Drive: Đã kết nối" nếu đúng.

Cơ chế cập nhật: mỗi client đang mở dashboard tự hỏi lại `/api/dashboard-data` mỗi ~7 giây; server
kiểm tra `modifiedTime` của file trên Drive (gọi rất nhẹ) và chỉ tải lại toàn bộ file khi có thay
đổi thật. Vì vậy thời gian từ lúc bạn lưu file Excel tới lúc dashboard hiển thị số mới rơi vào
khoảng 5-10 giây như yêu cầu, mà không cần chạy phần mềm nền nào trên máy bạn.

Nếu Drive lỗi tạm thời (mất mạng, thu hồi quyền...), dashboard tiếp tục hiển thị dữ liệu đã tải
thành công lần gần nhất; chỉ khi chưa từng tải được lần nào mới rơi về bản dự phòng đóng gói sẵn.

## 4. Deploy lên Vercel

1. Import repo này vào Vercel (https://vercel.com/new).
2. Vào **Project Settings → Environment Variables**, thêm đủ các biến trong `.env.example`
   (`SESSION_SECRET`, `ADMIN_PASSWORD`, `VIEWER_PASSWORD`, và 2 biến Google Drive nếu dùng).
3. Deploy. Link Vercel chính là "1 link public" duy nhất — dùng cả khi làm việc tại nhà, cơ quan,
   hay trên điện thoại, không cần thiết lập mạng nội bộ/LAN riêng.
4. Muốn đổi mật khẩu Admin/Viewer: sửa `ADMIN_PASSWORD`/`VIEWER_PASSWORD` trên Vercel rồi deploy
   lại (đây là giới hạn có chủ đích — xem mục "Giới hạn" bên dưới).

## 5. Khu vực quản trị (`/admin`, cần đăng nhập Admin)

- **Tổng quan hệ thống**: trạng thái kết nối Google Drive, ổ đĩa ghi được hay không, đã cấu hình
  AI chưa, nút "Đồng bộ lại ngay", và nhật ký đồng bộ gần đây.
- **Sửa code**: xem/sửa các file trong `app/`, `lib/`, `components/`, `proxy.ts` ngay trên trình
  duyệt. Nút Lưu **chỉ hoạt động khi chạy ở máy local** (ổ đĩa ghi được) — trên bản public sẽ báo
  lỗi rõ ràng thay vì âm thầm mất thay đổi. Sửa xong ở local thì dùng git để đẩy lên rồi Vercel tự
  deploy lại.
- **Hỏi đáp AI**: chat có kèm số liệu dashboard hiện tại làm ngữ cảnh. Cần set `ANTHROPIC_API_KEY`
  hoặc `OPENAI_API_KEY` trong `.env.local` (không commit lên git) — chưa có key thì trang vẫn mở
  được nhưng trả lời rõ là chưa cấu hình.

Mọi API phía sau các tính năng trên đều tự kiểm tra quyền ở server (đăng nhập + đúng vai trò
admin), không chỉ ẩn nút trên giao diện.

## 6. Tự sửa/xoá code an toàn (dùng git)

```bash
git status                 # xem đang thay đổi gì
git diff                   # xem chi tiết thay đổi
git checkout -- <file>     # hoàn tác 1 file chưa commit
git log --oneline          # xem lịch sử commit để quay lại khi cần
```

Chỉ commit khi bạn (hoặc yêu cầu Claude) chủ động muốn lưu một mốc thay đổi — mọi thay đổi chưa
commit đều có thể hoàn tác bằng `git checkout`.

## 7. Giới hạn / rủi ro cần biết

- **Không có phân quyền theo nhóm dữ liệu** — theo yêu cầu, mọi tài khoản (Admin lẫn Viewer) đều
  thấy toàn bộ dữ liệu. Nếu sau này cần giới hạn theo nhóm, đây là điểm cần thiết kế thêm.
- **Đổi mật khẩu cần deploy lại** — mật khẩu lưu ở biến môi trường (đơn giản, không cần thêm cơ
  sở dữ liệu), nên đổi mật khẩu trên bản public cần sửa env var trên Vercel rồi deploy lại, không
  có hiệu lực "ngay lập tức" như một trang quản lý user đầy đủ.
- **Nhật ký đồng bộ không bền trên serverless** — bản public chạy trên hạ tầng serverless, log
  đồng bộ lưu trong bộ nhớ tiến trình sẽ mất khi Vercel khởi động lại instance (thường sau vài
  phút không có traffic). Muốn xem log bền lâu dài cần nối thêm một nơi lưu trữ ngoài (ví dụ một
  bảng log trong database) — hiện chưa làm vì không cần thiết cho quy mô dữ liệu này.
- **Sửa code trên web chỉ dùng được ở local** — đúng như yêu cầu, vì server public có ổ đĩa chỉ
  đọc.
- **Chi phí xay cuống nhựa** đang tính theo giá trị cột "Xay nhựa/SP(vnđ)" có sẵn trong sheet gốc
  (không tách công thức xay nhựa tự tính lại từ dữ liệu thô hơn, vì công thức đó phụ thuộc nhiều
  thông số kỹ thuật khác không nằm trong sheet "Model SBS").
- Dữ liệu mẫu hiện có 20 dòng, trong đó dòng "HANDLE" bị bỏ qua vì thiếu giá trị "Giá chi tiết"
  hợp lệ trong file gốc — không phải lỗi của dashboard, cần bổ sung số liệu ở sheet gốc nếu muốn
  dòng này xuất hiện.

## Đã kiểm tra thực tế trước khi bàn giao

- Build production (`npm run build`) chạy sạch, không lỗi/không warning.
- Đăng nhập sai mật khẩu bị từ chối (401); đăng nhập đúng cấp đúng vai trò (admin/viewer).
- Viewer bị chặn ở cả trang `/admin` (redirect) lẫn mọi API `/api/admin/*` (403) — không chỉ ẩn
  nút trên giao diện.
- Thử path traversal (`../../../etc/passwd`) trên API sửa code bị chặn (400).
- Trang chi tiết linh kiện (`/parts/[id]`) tự kiểm tra đăng nhập riêng, không chỉ dựa vào layout
  cha; id không tồn tại trả về 404.
- Đã chụp ảnh giao diện thật ở 3 kích thước màn hình (điện thoại 390px, tablet 834px, desktop
  1440px) cả 2 theme sáng/tối, xác nhận carousel KPI trên điện thoại thực sự cuộn ngang được
  (kiểm tra `scrollWidth > clientWidth` bằng script, không chỉ nhìn ảnh chụp tĩnh).
- Test nhấp 1 lần mở panel trượt, nhấp đúp mở trang chi tiết trên thẻ KPI và bảng linh kiện.
- Test lưu file qua trình soạn code ở môi trường ghi được — lưu thành công, nội dung khớp.
- Test API AI chat khi chưa có API key — trả lỗi rõ ràng, không crash.
