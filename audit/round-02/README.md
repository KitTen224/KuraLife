# KURALIFE — THƯ MỤC KIỂM TOÁN THIẾT KẾ ĐỢT 2 (AUDIT ROUND 02)
## INDEPENDENT RE-AUDIT & VERIFICATION REPORT — CHỈ MỤC VÀ TỔNG QUAN

- **Dự án:** KuraLife (クラライフ) — Ứng dụng hỗ trợ người nước ngoài hiểu giấy tờ sinh hoạt và quản lý công việc tại Nhật Bản
- **Nhóm sinh viên:** ASIA UNITY
- **Đợt kiểm toán:** Round 02 (Independent Design Re-Audit & Post-Remediation Verification)
- **Thời điểm thực hiện:** 2026-10-30
- **Đơn vị kiểm toán độc lập:** Senior Software Architect, Technical Lead & Independent System Design Auditor
- **Kết luận chung:** **`CONDITIONALLY_READY` (CHƯA ĐỦ ĐIỀU KIỆN SẴN SÀNG TOÀN DIỆN — CÓ ĐIỀU KIỆN RÀNG BUỘC THEO MODULE)**
- **Điểm đánh giá chất lượng tổng thể:** **87.90 / 100** (Tăng **+7.45** điểm so với Round 01: 80.45/100)
- **Ranh giới triển khai:** Chỉ cho phép thiết kế và viết mã cục bộ với dữ liệu Mock đối với các module độc lập (Auth, UI Chụp ảnh đa trang, UI Dashboard/ToDo). Tuyệt đối **CHẶN (BLOCKED)** việc triển khai chính thức luồng Kiểm tra chất lượng ảnh (chờ Spike E1) và việc dựng hạ tầng AWS (chờ CloudFormation Template).

---

## 1. MỤC ĐÍCH CỦA ĐỢT KIỂM TOÁN ROUND 02

Sau khi Codex thực hiện 7 đợt khắc phục (Batches B1 đến B7) và đưa ra phản biện kiểm chứng tại [`CODEX_VERIFICATION.md`](CODEX_VERIFICATION.md), báo cáo Round 02 này được lập nhằm:
1. Đọc và đối chiếu chuẩn xác với hiện trạng thực tế của toàn bộ 13 file thiết kế (`sekkeisho/`), tài liệu phát hiện lỗi gốc [`FINDINGS.md`](../round-01/FINDINGS.md), kế hoạch [`REMEDIATION_BATCH_PLAN.md`](../round-01/REMEDIATION_BATCH_PLAN.md) và quyết định baseline [`2026-10-28_kuralife-design-baseline.md`](../../2026-10-28_kuralife-design-baseline.md).
2. Giữ nguyên 100% định nghĩa gốc của 14 findings Round 1 (`F01`–`F14`) và 4 findings bổ sung (`NEW-01`–`NEW-04`), không tráo đổi hay làm sai lệch ý nghĩa.
3. Phân định rạch ròi 3 cấp độ: **Đã chốt ở mức thiết kế (Design Specified)**, **Chưa đo kiểm runtime (Runtime Unverified)**, và **Bắt buộc phải thử nghiệm thực tế (Needs Experiment)**.
4. Đưa ra implementation gate trung thực, ngăn ngừa việc lập trình viên triển khai sai lệch schema, sai danh mục hoặc sai quy tắc nghiệp vụ đã thống nhất.

---

## 2. CHỈ MỤC TÀI LIỆU TRONG THƯ MỤC `audit/round-02/`

| Tên file | Mục đích nội dung | Định dạng | Đối tượng sử dụng |
|---|---|:---:|---|
| [README.md](README.md) | File chỉ mục (Index), tóm tắt kết quả kiểm toán Round 2, ma trận điểm số chính xác, và ranh giới triển khai an toàn. | Markdown | Toàn đội, Giáo viên, PM |
| [FINDINGS_STATUS.md](FINDINGS_STATUS.md) | Ma trận theo dõi trạng thái chi tiết của toàn bộ 20 mục (14 findings gốc + 4 findings bổ sung + 2 khoảng trống tài liệu), đối chiếu trực tiếp với source of truth. | Markdown | Lập trình viên, QA Tester |
| [FULL_REAUDIT_REPORT.md](FULL_REAUDIT_REPORT.md) | Toàn văn báo cáo kiểm toán độc lập chi tiết: Phân tích từng finding, đánh giá thoái lui, kiểm tra tính nhất quán đa tài liệu, và kế hoạch thử nghiệm kỹ thuật Spike E1. | Markdown | Technical Lead, Solution Architect |
| [CODEX_VERIFICATION.md](CODEX_VERIFICATION.md) | Văn bản phản biện kiểm chứng độc lập của Codex đối chiếu các sai lệch kỹ thuật và cơ sở dữ liệu thực tế. | Markdown | Auditor, Reviewer |

---

## 3. BẢNG TÍNH ĐIỂM CHẤT LƯỢNG THIẾT KẾ HỆ THỐNG (ROUND 01 vs ROUND 02)

Điểm số được tính toán lại một cách chặt chẽ, dựa trên bằng chứng tài liệu thực có trong workspace:

```text
┌────────────────────────────────────────────────────────────────────────┐
│                      KURALIFE AUDIT ROUND 02                           │
│                   OVERALL SCORE: 87.90 / 100                           │
│    VERDICT: CONDITIONALLY_READY (MODULE-LEVEL GATED IMPLEMENTATION)    │
└────────────────────────────────────────────────────────────────────────┘
```

| Tiêu chí đánh giá cốt lõi | Trọng số | Điểm R1 | Điểm R2 | Điểm quy đổi R2 | Đánh giá hiện trạng kỹ thuật theo tài liệu thực tế |
|---|---:|---:|---:|---:|---|
| **1. Requirement completeness** | 15% | 75 | **88** | 13.20 / 15.00 | [`KRL-FL-001`](../../sekkeisho/KRL-FL-001-function-list.md) v0.4 đã có 90 AC tiếng Nhật cho 16 FR, nhưng trạng thái còn là `Draft（受入条件案）`. |
| **2. System flow & logic** | 15% | 84 | **88** | 13.20 / 15.00 | [`KRL-SQ-001`](../../sekkeisho/KRL-SQ-001-sequence-diagram.md) v0.1 đã có 5 sơ đồ tuần tự chuẩn, nhưng báo cáo B7 ghi nhận render `NOT RUN`. |
| **3. Screen design & UX** | 10% | 80 | **88** | 8.80 / 10.00 | Đã dọn sạch ID ma, làm rõ Modal `MOD-AI-001` và `MOD-TODO-001`. Còn tồn tại 2 file Screen list song song. |
| **4. Database & data lifecycle** | 15% | 88 | **92** | 13.80 / 15.00 | [`KRL-TD-001`](../../sekkeisho/KRL-TD-001-table-definition.md) v0.7 chốt đúng 7 categories, quản lý token trong `user_devices`, index server purge 5 phút. |
| **5. API & AI contract** | 15% | 78 | **90** | 13.50 / 15.00 | [`KRL-API-001`](../../sekkeisho/KRL-API-001-api-design.md) v0.8 có `API-DOC-005` dịch toàn văn on-demand, model `gemini-3.8-flash`, `ja_simple`, đổi Wareki. Chưa đo độ trễ/payload dài thực tế. |
| **6. Security & privacy** | 10% | 92 | **94** | 9.40 / 10.00 | Pre-signed URL ảnh hóa đơn có TTL chặt chẽ 5 phút (300s), token mã hóa HMAC, che giấu PII, kiểm tra quyền sở hữu owner. |
| **7. Notification & payment** | 5% | 68 | **86** | 4.30 / 5.00 | Chốt FCM HTTP v1, gửi 09:00 JST lúc 3 ngày/1 ngày trước hạn, quá hạn chỉ báo trên app. `API-PAY-001/002` sửa/xóa record độc lập. Chưa test native FCM. |
| **8. Deployment feasibility** | 5% | 50 | **58** | 2.90 / 5.00 | [`KRL-INF-001`](../../sekkeisho/KRL-INF-001-infrastructure-design.md) v0.1 chốt topology 1 EC2, nhưng CloudFormation template `NOT STARTED`, VPC/Instance/Domain còn `TBD`. |
| **9. Testability & consistency** | 10% | 86 | **88** | 8.80 / 10.00 | [`KRL-TS-001`](../../sekkeisho/KRL-TS-001-test-specification.md) v0.3 đã nối trace test case, nhưng E1 chưa chạy, Mock Gemini chưa thực thi, PDF chưa cập nhật. |
| **TỔNG ĐIỂM CHẤT LƯỢNG** | **100%** | **80.45** | **87.90** | **87.90 / 100** | **ĐẠT MỨC KHẢ THI CÓ ĐIỀU KIỆN (TĂNG +7.45 ĐIỂM)** |

---

## 4. TỔNG HỢP TRẠNG THÁI KHẮC PHỤC FINDINGS

| Phân loại trạng thái | Số lượng | Danh sách mục theo dõi | Nhận định kỹ thuật |
|---|:---:|---|---|
| **FIXED (Mức thiết kế)** | **10** | `F02`, `F03`, `F05`, `F06`, `F10`, `F11`, `F12`, `F13`, `NEW-01`, `NEW-02`, `NEW-03` | Đặc tả đồng bộ xuyên suốt các tài liệu thiết kế Markdown. Sẵn sàng làm căn cứ viết code khi module tương ứng được mở khóa. |
| **PARTIALLY_FIXED** | **5** | `F01`, `F07`, `F08`, `F09`, `NEW-04` | Đã thiết kế cấu trúc chính nhưng còn phần `TBD`, chưa tạo template (F07), chưa duyệt AC (F09), render chưa chạy (F08), hoặc chưa đo kiểm runtime (F01, NEW-04). |
| **NEEDS_EXPERIMENT (P0 Blocker)** | **1** | `F04` | Thuật toán kiểm tra chất lượng ảnh client chưa có bộ ảnh mẫu có nhãn và chưa đo kiểm trên thiết bị di động thật. |
| **CLOSED (By Decision)** | **1** | `F14` | WBS offline: Duy trì link Notion theo quyết định D10 của nhóm. |
| **REGRESSIONS / DOC GAPS** | **2** | `REGRESSION-01`, `REGRESSION-02` | `REG-01`: PDF trong `sekkeisho/pdf/` bị cũ so với Markdown.<br>`REG-02`: Tồn tại song song 2 file Screen list (`v0.1` và `v0.2.md`). |

---

## 5. RANH GIỚI VÀ CHỐT CHẶN TRIỂN KHAI (IMPLEMENTATION GATES)

Để bảo đảm an toàn dữ liệu và tuân thủ các quyết định đã thống nhất của nhóm, các kỹ sư phát triển phải tuân thủ nghiêm ngặt các ranh giới sau:

###  ĐƯỢC PHÉP THỰC HIỆN NGAY
1. **Khởi tạo Database Schema:** Viết mã Migration PostgreSQL trên Supabase theo đúng [`KRL-TD-001`](../../sekkeisho/KRL-TD-001-table-definition.md) v0.7 với đúng **7 danh mục** (`administrative`, `insurance`, `tax`, `housing`, `utility`, `school`, `unknown`) và bảng `user_devices` quản lý token riêng biệt.
2. **Module Authentication:** Viết API và UI Đăng ký, Đăng nhập, Session check (`SCR-AUTH-001`, `SCR-AUTH-002`, `API-AUTH-001~004`). Lưu ý `display_name` là tùy chọn (cho phép `NULL`).
3. **Camera Chụp ảnh đa trang cục bộ:** Xây dựng màn hình `SCR-DOC-001` chụp ảnh nhiều trang và lưu tạm trong bộ nhớ máy client (chưa gắn bộ kiểm tra chất lượng ảnh).
4. **Dashboard & ToDo CRUD với dữ liệu Mock:** Dựng giao diện `SCR-HOME-001`, `SCR-TODO-001`, Bottom sheet `MOD-TODO-001` và viết các API CRUD ToDo (`API-TODO-001~006`).

### ⛔ BẮT BUỘC CHẶN (BLOCKED) — CHƯA ĐƯỢC CODE VÀO NHÁNH CHÍNH
1. **Kiểm tra chất lượng ảnh trên Client (`FR-DOC-002`, `SCR-DOC-002`):**
   - **Lý do:** Thuật toán Laplacian variance và Luminance chưa được chứng minh bằng thực nghiệm. Không được tự ý đưa các ngưỡng giả thuyết (100, 40-220) vào mã nguồn.
   - **Điều kiện mở khóa:** Hoàn thành **Spike E1** với bộ 50 ảnh có nhãn trên ít nhất 1 máy Android và 1 iPhone, đạt thời gian đo $< 300\text{ms}$ và tỷ lệ từ chối sai $< 5\%$.
2. **Dịch toàn văn tự động (`MOD-AI-001`):**
   - **Lý do:** Chưa kiểm chứng độ trễ và giới hạn token dài của Gemini khi dịch giấy tờ nhiều trang.
   - **Điều kiện mở khóa:** Backend viết Adapter theo đúng hợp đồng on-demand `API-DOC-005` (`kuralife-translation-v1`), chạy test mẫu đo thời gian phản hồi trước khi ghép vào UI.
3. **Triển khai hạ tầng AWS EC2 (`KRL-INF-001`):**
   - **Lý do:** Chưa có template CloudFormation (`NOT STARTED`), các thông số VPC, Subnet, Domain đang là `TBD`.
   - **Điều kiện mở khóa:** Thống nhất quyết định D5 và tạo file template `infrastructure/kuralife-ec2-stack.yml`.
4. **Push Notification trên thiết bị thật (`FR-NOT-001`):**
   - **Lý do:** Chưa cấu hình Firebase Console credentials và APNs certificates.
   - **Quy tắc bắt buộc khi code:** Gửi lúc **09:00 JST** vào **3 ngày và 1 ngày trước hạn**; quá hạn chỉ hiển thị cảnh báo trên màn hình, **không gửi push**.
