# Quản lý tiệm Giặt Là Cô Ba

Phần mềm web ghi phiếu giặt, tính tiền, theo dõi trạng thái và báo cáo doanh thu ngày cho tiệm Giặt Là Cô Ba.

## Yêu cầu môi trường

- Node.js `>= 22.13.0` (sử dụng `node:sqlite` và `node:test` có sẵn)

## Cách chạy

```bash
npm install
npm run build
npm start
```

Mở trình duyệt tại `http://localhost:4310` (đổi cổng qua biến môi trường `PORT`).

## Kiểm thử

```bash
npm test
```

## Chức năng hiện có

- Nhập phiếu: tên khách, số điện thoại (10 số bắt đầu bằng `0`), dịch vụ (`Giặt`: 15.000 đ/kg, `Giặt sấy`: 20.000 đ/kg, `Giặt ủi`: 30.000 đ/kg), số kg (`> 0` và `<= 100`), tùy chọn **Giặt gấp**.
- Quy tắc tính tiền (dùng chung `./src/pricing.js` cho cả giao diện và máy chủ):
  - Từ **5 kg** trở lên: giảm **10%**.
  - **Giặt gấp** (`express: true`): cộng thêm **30%** sau khi đã giảm giá (nếu có), hẹn trả **trong ngày**.
  - Phiếu thường (`express: false`): hẹn trả **sau 2 ngày**.
- Trạng thái phiếu:
  - `received` (**Mới nhận**) → `washing` (**Đang giặt**) → `ready` (**Chờ trả**) → `delivered` (**Đã trả**)
  - `received` (**Mới nhận**) → `cancelled` (**Đã huỷ**)
- Tìm kiếm theo tên / số điện thoại và lọc theo trạng thái.
- Báo cáo nhanh số phiếu đã trả và doanh thu trong ngày (`GET /api/report`).
- Xuất file CSV doanh thu cuối tháng: **chưa triển khai** (mã cũ đã bị chú thích bỏ trong `server.js`).

## API chính

- `GET /api/orders?q=&status=` — lấy danh sách phiếu (có trường `express`)
- `POST /api/orders` — tạo phiếu mới, nhận thêm trường tùy chọn `express` (`true` / `false`, mặc định `false`)
- `POST /api/orders/:id/status` — chuyển trạng thái theo vòng đời hợp lệ
- `GET /api/report?date=YYYY-MM-DD` — thống kê số phiếu đã trả và tổng tiền theo ngày

## Dữ liệu

- Lưu trong SQLite (`shop.db` ở thư mục gốc dự án, có thể đổi đường dẫn bằng biến môi trường `DB_PATH`).
- Khi khởi động bản mới trên dữ liệu cũ chưa có cột `express`, `server.js` tự chạy `ALTER TABLE orders ADD COLUMN express INTEGER NOT NULL DEFAULT 0` và giữ nguyên giá trị các phiếu cũ.
- Trước khi nâng cấp trên dữ liệu thật, nên sao lưu `shop.db` thành bản dự phòng.
