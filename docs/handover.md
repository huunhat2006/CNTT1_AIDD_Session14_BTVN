# Tài liệu bàn giao: Giặt Là Cô Ba

Người bàn giao: Đội nhận bàn giao (CNTT1)                     Ngày: 31/12/2026

## App làm gì

Ứng dụng web nhỏ ghi nhận và theo dõi phiếu giặt cho tiệm Giặt Là Cô Ba: tạo phiếu mới (có tạm tính), tìm kiếm/lọc phiếu, chuyển trạng thái vòng đời, xem báo cáo doanh thu ngày, và hỗ trợ tùy chọn **Giặt gấp** (`express`).

## Cách chạy và kiểm

```bash
npm install
npm run build
npm start
```

- Địa chỉ mặc định: `http://localhost:4310` (đổi bằng biến `PORT`).
- Cơ sở dữ liệu: SQLite `./shop.db` (đổi bằng biến `DB_PATH`).
- Kiểm thử tự động: `npm test` (sử dụng `node:test`, chạy trên DB tạm, không đụng `./shop.db`).

## Sơ đồ

### Kiến trúc hệ thống

```mermaid
flowchart LR
  UI["React UI (src/App.jsx)"] --> Pricing["Shared Pricing (src/pricing.js)"]
  UI -->|"fetch /api/*"| Server["Node HTTP Server (server.js)"]
  Server --> Pricing
  Server -->|"node:sqlite"| DB["SQLite (shop.db)"]
```

### Vòng đời một phiếu giặt

```mermaid
stateDiagram-v2
  [*] --> received: POST /api/orders
  received --> washing: POST /api/orders/:id/status
  received --> cancelled: POST /api/orders/:id/status
  washing --> ready: POST /api/orders/:id/status
  ready --> delivered: POST /api/orders/:id/status
  delivered --> [*]
  cancelled --> [*]
```

Ba điều agent giải thích mà tôi đã tự đối chiếu:

| Điều agent nói | Tôi kiểm bằng cách | Đúng hay sai |
|---|---|---|
| Máy chủ chạy ở cổng `4310` và lưu dữ liệu bằng SQLite (`shop.db`), không phải cổng `3000` / `data.json`. | Đọc `./server.js` dòng 9–10 (`PORT \|\| 4310`, `DB_PATH \|\| join(root, 'shop.db')`) và chạy thử server test. | Đúng |
| Lỗi Phiếu #7 do `./server.js` dòng 59 dùng `weight > 5` thay vì `weight >= 5` trong khi `./src/App.jsx` dòng 28 dùng `w >= 5`. | Chạy `./docs/evidence/01-bug7-red.txt`: `POST /api/orders` với 5 kg `wash_dry` trả `100000` thay vì `90000`. | Đúng |
| Tính năng xuất CSV trong README cũ thực tế chưa tồn tại (chỉ là block comment bị bỏ). | Đọc `./server.js` dòng 115–117 (`/* xuat csv - bo roi ... */`). | Đúng |

## README cũ sai ở đâu

1. Ghi lệnh chạy `npm run server`, trong khi `./package.json` chỉ có `npm start`.
2. Ghi địa chỉ `http://localhost:3000`, trong khi cổng mặc định trong `./server.js` là `4310`.
3. Ghi "Giảm 10% cho đơn từ 10 kg", trong khi bảng giá tại quầy là từ **5 kg**.
4. Ghi trạng thái thiếu (`dang nhan -> dang giat -> da tra`), bỏ sót `ready` (**Chờ trả**) và `cancelled` (**Đã huỷ**).
5. Ghi có chức năng "Xuất file CSV doanh thu cuối tháng", nhưng thực tế đã bị bỏ.
6. Ghi dữ liệu lưu ở `data.json`, trong khi thực tế lưu trong SQLite `shop.db` (đổi được qua `DB_PATH`).
7. Không nhắc cần chạy `npm run build` trước `npm start` và yêu cầu Node.js `>= 22.13.0`.

## Phiếu lỗi #7

- **Cách tái hiện:** Gửi `POST /api/orders` với dịch vụ `wash_dry`, số kg `5` (tương ứng phiếu của chị Hạnh). Giao diện tạm tính hiện `90.000 đ` nhưng máy chủ lưu `100000`.
- **Nguyên nhân (lời của tôi):** Hai nơi tính tiền bị tách rời; giao diện kiểm `w >= 5` đúng quy tắc giảm 10% từ 5 kg, còn máy chủ kiểm `weight > 5` nên bỏ sót mốc đúng 5 kg.
- **Đã sửa gì:** Commit `728296f` — sửa `./server.js` dòng 59 thành `weight >= 5`, thêm script `"test": "node --test"` và bộ test API `./tests/orders.api.test.js`. (Đến commit `97576c2`, tách tiếp hàm tính tiền dùng chung `./src/pricing.js` cho cả UI và server.)
- **Test đỏ trước, xanh sau (dán kết quả):**
  - Đỏ (`./docs/evidence/01-bug7-red.txt`): `tests 3 | pass 1 | fail 2` — `5kg wash_dry`: `100000 !== 90000`; `5kg wash`: `75000 !== 67500`.
  - Xanh (`./docs/evidence/02-bug7-green.txt`): `tests 3 | pass 3 | fail 0`.
- **Phiếu đã lưu sai trước đó: xử lý thế nào, ai quyết:** Phiếu của chị Hạnh (`id: 4` trong seed mẫu, `5 kg wash_dry`, `total: 100000`) được giữ nguyên trong dữ liệu lịch sử để không tự ý sửa sổ sách cũ. Chủ tiệm (cô Ba) sẽ quyết định hoàn tiền chênh lệch 10.000 đ hoặc điều chỉnh phiếu khi trả đồ.

## Yêu cầu đổi: giặt gấp

- **Đã đổi gì (commit `97576c2`):**
  - Tạo `./src/pricing.js` dùng chung cho cả `./src/App.jsx` và `./server.js`, bảo đảm tạm tính luôn khớp số tiền lưu DB (`express` cộng 30% sau khi đã giảm 10% nếu `>= 5 kg`).
  - `./server.js`: thêm cột `express INTEGER NOT NULL DEFAULT 0` kèm migration an toàn khi khởi động; `POST /api/orders` nhận `express` (`true`/`false`, mặc định `false`); nếu gấp thì `pickupDate = receivedDate` (trong ngày), thường thì `+2` ngày; API trả kèm trường boolean `express`.
  - `./src/App.jsx` & `./src/style.css`: thêm ô chọn **Giặt gấp (+30%, trả trong ngày)** và nhãn **GẤP** nổi bật trên thẻ phiếu.
  - Bổ sung `./tests/pricing.test.js` và test API cho `3 kg wash_dry` gấp (`78000`), `5 kg wash_dry` gấp (`117000`), mặc định `express: false`.
- **Dữ liệu cũ được giữ bằng cách nào, tôi đã thử ra sao:**
  - Dùng `PRAGMA table_info(orders)` kiểm tra cột `express`; chỉ chạy `ALTER TABLE orders ADD COLUMN express INTEGER NOT NULL DEFAULT 0` nếu chưa có cột.
  - Đã tạo thử một file `shop.db` cấu trúc cũ chứa phiếu `Chị Hạnh` (`total: 100000`), sao lưu thành `shop.db.bak`, rồi chạy server mới lên trên file đó (xem `./docs/evidence/04-legacy-db-migration.txt`). Kết quả: phiếu giữ nguyên `total: 100000` và có `express: false`.
- **Cách quay lại bản trước:**
  - Dừng server, khôi phục bản sao lưu `shop.db.bak` về `shop.db`, rồi checkout commit trước khi nâng cấp (`git checkout 728296f`).

## Rủi ro và nợ kỹ thuật (chưa làm)

- **Seed dữ liệu mẫu trong `./server.js` dòng 29** vẫn ghi `Chị Hạnh` `total: 100000` để giữ nguyên trạng dữ liệu bàn giao.
- **Kiểm tra dữ liệu `express` ở API:** hiện dùng `b.express === true`; nếu client gửi chuỗi `"true"` sẽ bị coi là `false` (chủ đích để an toàn, tránh hiểu sai kiểu dữ liệu).
- **Chưa có màn hình/API sửa hoặc xóa phiếu** và chưa có tính năng in phiếu hay xuất CSV.
- **Chưa có kiểm thử tự động giao diện (E2E/Playwright)** cho ô checkbox Giặt gấp và nhãn `GẤP` do gói bài tập không kèm trình duyệt tự động.
- **Không có xử lý lỗi mạng / lỗi JSON hỏng trên UI** (`fetch` trong `./src/App.jsx` chưa có `.catch`).
- **Tài liệu bảo mật:** Ứng dụng hiện không có xác thực người dùng, phù hợp chạy nội bộ trên máy quầy tiệm.
