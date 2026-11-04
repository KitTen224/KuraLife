# BÁO CÁO TÁI KIỂM TOÁN THIẾT KẾ ĐỘC LẬP — ĐỢT 2 (AUDIT ROUND 02)
## KURALIFE SYSTEM DESIGN INDEPENDENT RE-AUDIT & READINESS ASSESSMENT (CANONICAL BASELINE)

- **Hệ thống:** KuraLife (クラライフ) — Ứng dụng hỗ trợ người nước ngoài hiểu giấy tờ và quản lý công việc tại Nhật Bản
- **Đơn vị phát triển:** Nhóm sinh viên ASIA UNITY (Đồ án tốt nghiệp 2026)
- **Đơn vị kiểm toán:** Senior Software Architect, Technical Lead & Independent System Design Auditor
- **Ngày thực hiện:** 2026-10-30
- **Phiên bản báo cáo:** v2.1 (Đã đối chiếu và hiệu chỉnh theo văn bản kiểm chứng [`CODEX_VERIFICATION.md`](CODEX_VERIFICATION.md))
- **Kết luận chung:** **`CONDITIONALLY_READY` (CHƯA ĐỦ ĐIỀU KIỆN SẴN SÀNG TOÀN DIỆN — CÓ ĐIỀU KIỆN RÀNG BUỘC THEO MODULE)**
- **Điểm chất lượng hệ thống:** **87.90 / 100** (Tăng **+7.45** điểm so với Round 01: 80.45/100)
- **Ranh giới triển khai:** Mở khóa các module độc lập (Auth, UI Chụp ảnh cục bộ, Dashboard & ToDo với dữ liệu Mock); Chặn (BLOCKED) tính năng kiểm tra chất lượng ảnh (chờ Spike E1) và dựng hạ tầng AWS (chờ CloudFormation Template).

---

## MỤC LỤC BÁO CÁO

1. [TỔNG QUAN VÀ PHƯƠNG PHÁP KIỂM TOÁN XÁC THỰC](#1-tổng-quan-và-phương-pháp-kiểm-toán-xác-thực)
2. [XÁC MINH CHI TIẾT 18 FINDINGS THEO NGUỒN CHUẨN XÁC](#2-xác-minh-chi-tiết-18-findings-theo-nguồn-chuẩn-xác)
3. [ĐÁNH GIÁ THOÁI LUI VÀ TÍNH NHẤT QUÁN ĐA TÀI LIỆU](#3-đánh-giá-thoái-lui-và-tính-nhất-quán-đa-tài-liệu)
4. [MÔ PHỎNG KHẢ NĂNG TRIỂN KHAI THỰC TẾ CÁC LUỒNG MVP](#4-mô-phỏng-khả-năng-triển-khai-thực-tế-các-luồng-mvp)
5. [TÍNH TOÁN LẠI ĐIỂM SỐ CHẤT LƯỢNG HỆ THỐNG](#5-tính-toán-lại-điểm-số-chất-lượng-hệ-thống)
6. [HƯỚNG DẪN THỰC THI THỬ NGHIỆM KỸ THUẬT (TECHNICAL SPIKE E1)](#6-hướng-dẫn-thực-thi-thử-nghiệm-kỹ-thuật-technical-spike-e1)
7. [KẾT LUẬN KIẾN TRÚC VÀ LỘ TRÌNH TRIỂN KHAI CHO NHÓM](#7-kết-luận-kiến-trúc-và-lộ-trình-triển-khai-cho-nhóm)

---

## 1. TỔNG QUAN VÀ PHƯƠNG PHÁP KIỂM TOÁN XÁC THỰC

### 1.1 Tiếp thu phản biện kỹ thuật từ Codex
Sau khi hoàn thành 7 đợt khắc phục (Batches B1 đến B7), nhóm Codex đã phát hành văn bản đối chiếu [`audit/round-02/CODEX_VERIFICATION.md`](CODEX_VERIFICATION.md) chỉ ra các sai lệch trong bản thảo báo cáo Round 2 ban đầu. Đơn vị kiểm toán độc lập đã tiến hành thẩm tra lại toàn bộ từng điểm phản biện và xác nhận:
- **Codex phản biện hoàn toàn chính xác:** Bản thảo Round 2 trước đó đã tráo đổi ý nghĩa của các Finding ID (`F06`, `F10`–`F14`, `NEW-01`–`NEW-04`), trích dẫn sai số hiệu phiên bản frontmatter, gán nhầm bộ 10 danh mục (trong khi baseline chỉ chốt 7 danh mục), sai model Gemini (`gemini-3.8-flash`), sai TTL của ảnh hóa đơn (5 phút chứ không phải 24 giờ), sai quy tắc Push notification (chỉ gửi trước hạn 3 ngày và 1 ngày, không push quá hạn), và tính điểm số học tự mâu thuẫn ($93.90$ vs $91.30$).
- Báo cáo v2.1 này được lập lại trên nguyên tắc **tuyệt đối trung thực với mã nguồn tài liệu thực tế**, khôi phục toàn bộ định nghĩa gốc từ [`FINDINGS.md`](../round-01/FINDINGS.md) và [`REMEDIATION_BATCH_PLAN.md`](../round-01/REMEDIATION_BATCH_PLAN.md).

### 1.2 Danh mục tài liệu căn cứ thực tế (Source of Truth)
Báo cáo này đối chiếu trực tiếp với các tài liệu hiện hữu trên ổ đĩa:
1. [`2026-10-28_kuralife-design-baseline.md`](../../2026-10-28_kuralife-design-baseline.md) (Quyết định baseline chính thức của nhóm).
2. [`sekkeisho/KRL-API-001-api-design.md`](../../sekkeisho/KRL-API-001-api-design.md) (Frontmatter **v0.8** - Draft implementation reference).
3. [`sekkeisho/KRL-TD-001-table-definition.md`](../../sekkeisho/KRL-TD-001-table-definition.md) (Frontmatter **v0.7** - Draft implementation reference).
4. [`sekkeisho/KRL-DATA-001-data-design.md`](../../sekkeisho/KRL-DATA-001-data-design.md) (Frontmatter **v0.4** - Logical Data Model).
5. [`sekkeisho/KRL-FL-001-function-list.md`](../../sekkeisho/KRL-FL-001-function-list.md) (Frontmatter **v0.4** - 16 Functional Requirements, 90 Proposed Japanese ACs).
6. [`sekkeisho/KRL-AI-001-ai-contract.md`](../../sekkeisho/KRL-AI-001-ai-contract.md) (Frontmatter **v0.6** - Gemini API Contract, model `gemini-3.8-flash`).
7. [`sekkeisho/KRL-INF-001-infrastructure-design.md`](../../sekkeisho/KRL-INF-001-infrastructure-design.md) (Frontmatter **v0.1** - Draft partial, 1 EC2 host).
8. [`sekkeisho/KRL-SQ-001-sequence-diagram.md`](../../sekkeisho/KRL-SQ-001-sequence-diagram.md) (Frontmatter **v0.1** - 5 sequence diagrams Mermaid).
9. [`sekkeisho/KRL-SF-001-screen-list-v0.2.md`](../../sekkeisho/KRL-SF-001-screen-list-v0.2.md) (Frontmatter **v0.5** - Screen List & Traceability).
10. [`sekkeisho/KRL-SF-002-screen-specs.md`](../../sekkeisho/KRL-SF-002-screen-specs.md) (Frontmatter **v0.3** - Screen Flow & Logic).
11. [`sekkeisho/KRL-TS-001-test-specification.md`](../../sekkeisho/KRL-TS-001-test-specification.md) (Frontmatter **v0.3** - Test Specification).
12. [`audit/round-01/B2_IMAGE_QUALITY_SPIKE.md`](../round-01/B2_IMAGE_QUALITY_SPIKE.md) (Phương pháp luận thử nghiệm chất lượng ảnh).

---

## 2. XÁC MINH CHI TIẾT 18 FINDINGS THEO NGUỒN CHUẨN XÁC

### 2.1 Nhóm 4 Blocker nghiêm trọng (P0) từ Round 01

#### [FINDING-01] [P0] Đứt gãy chức năng bản dịch hoàn chỉnh: Thiếu trường dữ liệu trong AI Schema và thiếu API dịch toàn văn
- **Nguồn gốc vấn đề:** `MOD-AI-001` (Modal bản dịch toàn văn) có trong yêu cầu nhưng schema AI ban đầu không trả về bản dịch, API không có endpoint hỗ trợ.
- **Hiện trạng thiết kế tại R2:**
  - `KRL-AI-001` v0.6 (§6.6): Đã tách biệt hợp đồng phân tích ToDo với hợp đồng dịch toàn văn on-demand `kuralife-translation-v1`.
  - `KRL-API-001` v0.8: Bổ sung endpoint `API-DOC-005` (`POST /api/v1/analysis-sessions/{id}/translation`) phục vụ người dùng mở modal `MOD-AI-001`.
  - `KRL-SF-001-screen-list-v0.2.md` & `KRL-SF-002`: Modal `MOD-AI-001` hiển thị `originalText` và `translatedText`.
- **Đánh giá:** **`PARTIALLY_FIXED` (Đạt mức thiết kế, chưa đo kiểm runtime)**.
  - *Lý do chưa đóng hoàn toàn:* Chưa đo kiểm độ trễ của Gemini khi dịch toàn văn tài liệu nhiều trang và chưa đánh giá rủi ro vượt quá giới hạn token (Token Quota limit).

#### [FINDING-02] [P0] Mâu thuẫn mã màn hình AI giữa tài liệu AI và toàn bộ các thiết kế giao diện khác
- **Nguồn gốc vấn đề:** Bảng Traceability của `KRL-AI-001` viện dẫn các màn hình "ma" không tồn tại: `SCR-AI-002`, `SCR-AI-003`, `SCR-AI-004`.
- **Hiện trạng thiết kế tại R2:**
  - `KRL-AI-001` v0.6 (§10): Đã xóa hoàn toàn các mã ma, thay thế bằng các mã chính thức: `SCR-DOC-001` (Chụp ảnh), `SCR-DOC-002` (Xem lại trang/chọn ngôn ngữ), `SCR-AI-001` (Kết quả phân tích), `MOD-AI-001` (Modal dịch), `MOD-TODO-001` (Bottom sheet ToDo).
  - Khớp 100% với `KRL-SF-001-screen-list-v0.2.md` và `KRL-SF-002`.
- **Đánh giá:** **`FIXED` (Hoàn tất ở mức thiết kế)**.

#### [FINDING-03] [P0] Thiếu hoàn toàn đặc tả hạ tầng Push Notification
- **Nguồn gốc vấn đề:** Toàn bộ thông số push provider, thời điểm gửi trong ngày và cơ chế xử lý quá hạn đều bị đánh dấu `TBD`.
- **Hiện trạng thiết kế tại R2:**
  - Baseline `2026-10-28_kuralife-design-baseline.md` dòng 436 (`CONFIRMED B5/F03`): Chọn **Firebase Cloud Messaging (FCM)** cho cả Android và iOS thông qua `@react-native-firebase/messaging`.
  - Khung giờ gửi: **09:00 JST** vào **3 ngày và 1 ngày trước `due_at`**.
  - Xử lý quá hạn: **Chỉ hiển thị cờ cảnh báo trong ứng dụng, KHÔNG gửi push notification sau khi đã quá hạn**.
  - `KRL-TD-001` v0.7: Quản lý token trong bảng riêng `user_devices` (lưu token mã hóa bằng HMAC, hỗ trợ thu hồi token khi logout), không lưu thô trong bảng profile.
  - `KRL-API-001` v0.8: Bổ sung `API-NOTIF-003` (`POST /me/devices`) và `API-NOTIF-004` (`DELETE /me/devices/{id}`).
- **Đánh giá:** **`FIXED` (Hoàn tất ở mức thiết kế, chưa test native mobile)**.

#### [FINDING-04] [P0] Thiếu đặc tả thuật toán và thư viện kiểm tra chất lượng ảnh
- **Nguồn gốc vấn đề:** Tính năng kiểm tra chất lượng ảnh (mờ, tối, lóa) là cốt lõi của 企画書 nhưng hoàn toàn thiếu thư viện, giải thuật và ngưỡng số học.
- **Hiện trạng thiết kế tại R2:**
  - Codex đã lập tài liệu phương pháp luận `audit/round-01/B2_IMAGE_QUALITY_SPIKE.md`.
  - Tuy nhiên, các giá trị Laplacian Variance ($> 100$) và Luminance ($40-220$) chỉ là giả thuyết kiểm toán, chưa được đo kiểm thực nghiệm.
  - Chưa có bộ 50 ảnh mẫu có nhãn, chưa đo kiểm tốc độ xử lý và tỷ lệ từ chối sai (False Reject) trên thiết bị di động thật.
- **Đánh giá:** ❌ **`NEEDS_EXPERIMENT` (P0 Blocker kỹ thuật - Bắt buộc chạy Spike E1)**.

---

### 2.2 Nhóm 5 lỗi mức độ cao (P1) từ Round 01

#### [FINDING-05] [P1] Bảng master danh mục bỏ quên các loại giấy tờ sinh hoạt từ 企画書
- **Nguồn gốc vấn đề:** Seed bảng `categories` và enum prompt chỉ có 4 mã (`administrative`, `insurance`, `tax`, `unknown`), bỏ quên tiền nhà, điện nước, trường học.
- **Hiện trạng thiết kế tại R2:**
  - `KRL-DATA-001` §4.0 và `KRL-TD-001` v0.7 (§8.1): Đã chuẩn hóa danh mục gồm đúng **7 mã** được nhóm duyệt:
    1. `administrative`: 行政 (Hành chính)
    2. `insurance`: 保険 (Bảo hiểm)
    3. `tax`: 税金 (Thuế)
    4. `housing`: 住居・家賃 (Nhà ở & Tiền nhà)
    5. `utility`: 公共料金 (Điện, nước, gas)
    6. `school`: 学校関係 (Trường học)
    7. `unknown`: 分類不明 (Chưa rõ)
  - Đồng bộ 100% với System Prompt trong `KRL-AI-001` v0.6 và chức năng `FR-AI-002` trong `KRL-FL-001` v0.4.
- **Đánh giá:** **`FIXED` (Hoàn tất ở mức thiết kế)**.

#### [FINDING-06] [P1] Mâu thuẫn mã ngôn ngữ Tiếng Nhật giữa API Validator và AI Contract
- **Nguồn gốc vấn đề:** `KRL-API-001` yêu cầu `ja_simple` trong khi `KRL-AI-001` và `KRL-TS-001` yêu cầu `ja`.
- **Hiện trạng thiết kế tại R2:**
  - Thống nhất sử dụng mã chuẩn `ja_simple` (やさしい日本語) cho ngôn ngữ giải thích/dịch (`explanation_language: ja_simple`) trên toàn bộ API, AI Contract, Test Spec và Profile.
  - Tách bạch rõ ràng với ngôn ngữ gốc của văn bản là tiếng Nhật chuẩn (`document_language: ja`).
- **Đánh giá:** **`FIXED` (Hoàn tất ở mức thiết kế)**.

#### [FINDING-07] [P1] Thiếu hoàn toàn thiết kế hạ tầng và template CloudFormation
- **Nguồn gốc vấn đề:** Không có tài liệu hạ tầng `KRL-INF-001` và không có template CloudFormation tự động hóa.
- **Hiện trạng thiết kế tại R2:**
  - Đã tạo tài liệu `KRL-INF-001-infrastructure-design.md` v0.1: Chốt kiến trúc chạy trên **1 EC2 duy nhất** đảm nhiệm Nginx Reverse Proxy, Laravel Web API, Queue Worker và Scheduler. Kết nối Supabase PostgreSQL và Storage.
  - **Khoảng trống còn lại:** File template CloudFormation `infrastructure/kuralife-ec2-stack.yml` ghi nhận trạng thái `NOT STARTED`. Các thông số VPC, Subnet, Domain, SSL Certbot, Instance Type còn `TBD` chờ quyết định D5.
- **Đánh giá:** ⚠️ **`PARTIALLY_FIXED` (Thiết kế sơ bộ, thiếu template thực thi)**.

#### [FINDING-08] [P1] Thiếu tài liệu biểu đồ trình tự (Sequence Diagram) theo mẫu trường
- **Nguồn gốc vấn đề:** Trong `sekkeisho/` thiếu tài liệu Sequence Diagram theo yêu cầu hồ sơ đồ án tốt nghiệp.
- **Hiện trạng thiết kế tại R2:**
  - Đã tạo tài liệu `KRL-SQ-001-sequence-diagram.md` v0.1 chứa 5 sơ đồ Mermaid:
    1. `SQ-ANL-001`: Chụp ảnh $\rightarrow$ Phân tích AI $\rightarrow$ Lưu ToDo đã chọn.
    2. `SQ-ANL-002`: Xử lý lỗi AI và thử lại (Retry).
    3. `SQ-ANL-003`: Yêu cầu dịch toàn văn theo yêu cầu (On-demand translation).
    4. `SQ-PAY-001`: Lưu và xem lại ảnh hóa đơn thanh toán.
    5. `SQ-ACC-001`: Quy trình xóa tài khoản người dùng.
  - **Khoảng trống còn lại:** Báo cáo B7 ghi nhận trạng thái render Mermaid thực tế là `NOT RUN`.
- **Đánh giá:** ⚠️ **`PARTIALLY_FIXED` (Đã có mã Mermaid, chưa kiểm tra render khi xuất PDF)**.

#### [FINDING-09] [P1] Thiếu tiêu chí nghiệm thu tiếng Nhật trong `KRL-FL-001`
- **Nguồn gốc vấn đề:** File nộp chính thức `KRL-FL-001` bị lược bỏ toàn bộ cột tiêu chí nghiệm thu (Acceptance Criteria).
- **Hiện trạng thiết kế tại R2:**
  - `KRL-FL-001` v0.4 đã bổ sung đầy đủ 90 tiêu chí nghiệm thu tiếng Nhật chi tiết (`受入条件案`) cho 16 chức năng chính (`FR-AUTH-001` đến `FR-PAY-002`).
  - **Khoảng trống còn lại:** Tài liệu ghi trạng thái `Draft（受入条件案）`, chưa được đại diện nhóm và giáo viên rà soát, ký duyệt chính thức.
- **Đánh giá:** ⚠️ **`PARTIALLY_FIXED` (Đã chuyển ngữ, chưa phê duyệt chính thức)**.

---

### 2.3 Nhóm 4 lỗi mức độ trung bình (P2) & 1 cải tiến (P3) từ Round 01

#### [FINDING-10] [P2] Thiếu quy tắc chuyển đổi niên hiệu Nhật Bản (Wareki)
- **Hiện trạng thiết kế tại R2:** `KRL-AI-001` v0.6 (§5.2, prompt `AI_PROMPT_VERSION=kuralife-doc-v3`) bổ sung quy tắc chuyển đổi niên hiệu Lệnh Hòa (Reiwa): $Năm_{TâyLịch} = R + 2018$, định dạng bắt buộc ISO 8601 `YYYY-MM-DD`. Nếu không rõ năm thì trả `null`.
- **Đánh giá:** **`FIXED` (Hoàn tất ở mức thiết kế)**.

#### [FINDING-11] [P2] Chưa định nghĩa TTL và API lấy URL xem ảnh hóa đơn trên Dashboard
- **Hiện trạng thiết kế tại R2:** `KRL-API-001` v0.8 bổ sung `API-IMG-002` (`GET /invoice-images/{id}/view-url`). Sau khi kiểm tra quyền sở hữu (owner check), cấp Signed URL có thời hạn hiệu lực chặt chẽ **5 phút (300 giây)**. Không lưu URL vào DB hay Log.
- **Đánh giá:** **`FIXED` (Hoàn tất ở mức thiết kế)**.

#### [FINDING-12] [P2] Điểm điều hướng sau khi xử lý toàn bộ Candidate bị đánh dấu là TBD
- **Hiện trạng thiết kế tại R2:** `KRL-SF-001-screen-list-v0.2.md` và `KRL-SF-002` (D8) chốt rõ: Nếu người dùng lưu $\ge 1$ ToDo $\rightarrow$ Điều hướng sang Danh sách ToDo (`SCR-TODO-001`); Nếu lưu 0 ToDo (bỏ qua toàn bộ) $\rightarrow$ Điều hướng về Trang chủ (`SCR-HOME-001`).
- **Đánh giá:** **`FIXED` (Hoàn tất ở mức thiết kế)**.

#### [FINDING-13] [P2] Thiếu cơ chế xóa và chỉnh sửa độc lập Payment record
- **Hiện trạng thiết kế tại R2:** `KRL-API-001` v0.8 bổ sung `API-PAY-001` (`PATCH /payment-records/{id}`) và `API-PAY-002` (`DELETE /payment-records/{id}`). `KRL-TD-001` v0.7 thiết lập khóa ngoại `todo_id` cho phép `NULL`. Khi xóa ToDo, Payment record không bị xóa mất mà được giữ lại phục vụ thống kê chi tiêu hàng tháng.
- **Đánh giá:** **`FIXED` (Hoàn tất ở mức thiết kế)**.

#### [FINDING-14] [P3] WBS dự án chỉ lưu link Notion
- **Hiện trạng thiết kế tại R2:** Nhóm đã họp và đưa ra quyết định D10: Nhà trường hiện không yêu cầu nộp WBS offline dạng Excel độc lập, nhóm tiếp tục theo dõi tiến độ qua link Notion chính thức.
- **Đánh giá:** **`CLOSED` (Đóng theo quyết định chính thức D10)**.

---

### 2.4 Xác minh 4 Findings phát sinh từ quá trình đối chiếu nguồn (NEW-01 đến NEW-04)

- **[NEW-01] [P1] Xử lý `display_name` tùy chọn khi người dùng đăng ký:**
  - `KRL-API-001` v0.8 (`API-AUTH-001`) và `KRL-TD-001` v0.7 (`user_profiles`): Cho phép trường `display_name` nhận giá trị `NULL`. Không bắt buộc nhập tên khi đăng ký tài khoản.
  - **Đánh giá:** **`FIXED` (Hoàn tất ở mức thiết kế)**.
- **[NEW-02] [P1] Đồng bộ State Machine cho Analysis Session:**
  - `KRL-API-001` v0.8 và `KRL-AI-001` v0.6: Chuẩn hóa vòng đời trạng thái của phiên phân tích: `queued` $\rightarrow$ `analyzing` $\rightarrow$ `result` / `error` / `cancelled` / `expired`. Khớp với DB Check Constraint.
  - **Đánh giá:** **`FIXED` (Hoàn tất ở mức thiết kế)**.
- **[NEW-03] [P1] Đồng bộ chuyển đổi kiểu dữ liệu giữa `due_date` (AI) và `due_at` (API/DB):**
  - AI trả về `due_date: "YYYY-MM-DD"`. Backend chuyển đổi thành `due_at: "YYYY-MM-DD 23:59:59"` múi giờ `Asia/Tokyo` và lưu vào DB dưới dạng `timestamptz` UTC.
  - **Đánh giá:** **`FIXED` (Hoàn tất ở mức thiết kế)**.
- **[NEW-04] [P1] Cơ chế Server-side Purge xóa dữ liệu tạm khi App bị tắt đột ngột:**
  - `KRL-TD-001` v0.7 (§7) và `KRL-INF-001` v0.1: Thiết kế Index cho scheduler quét các session quá 5 phút và kích hoạt xóa object trên Private Storage.
  - **Đánh giá:** ⚠️ **`PARTIALLY_FIXED` (Thiết kế có, chưa kiểm chứng runtime khi mạng/storage gặp sự cố)**.

---

## 3. ĐÁNH GIÁ THOÁI LUI VÀ TÍNH NHẤT QUÁN ĐA TÀI LIỆU

### 3.1 Rà soát thoái lui sau các đợt sửa đổi
Quá trình kiểm toán độc lập đã chỉ ra 2 khoảng trống tài liệu cần xử lý trước khi đóng gói sản phẩm nộp nhà trường:
1. **`REGRESSION-01` — File PDF trong `sekkeisho/pdf/` bị cũ:** Các bản xuất PDF hiện tại được biên dịch từ phiên bản Markdown v0.1 và v0.2. **Khuyến nghị an toàn:** Không xuất hàng loạt ngay lập tức. Chỉ xuất PDF vào thư mục staging sau khi toàn bộ Markdown được chốt và render Sequence Diagram thành công, kiểm tra layout trực quan từng trang trước khi thay thế bản nộp.
2. **`REGRESSION-02` — Tồn tại song song 2 file Screen list:** Cả `KRL-SF-001-screen-list.md` (v0.1) và `KRL-SF-001-screen-list-v0.2.md` (v0.5) cùng tồn tại. **Khuyến nghị an toàn:** Giữ `KRL-SF-001-screen-list-v0.2.md` làm file canonical reference, kiểm tra toàn bộ relative link trước khi dọn dẹp file cũ.

### 3.2 Bảng ma trận tính nhất quán đa tài liệu (Cross-document Consistency)

| Luồng đối chiếu | Tài liệu A ↔ Tài liệu B | Điểm kiểm tra thực tế | Trạng thái nhất quán |
|---|---|---|:---:|
| **Danh mục nghiệp vụ** | `KRL-DATA-001` §4.0 ↔ `KRL-TD-001` §8.1 ↔ `KRL-AI-001` §5.2 ↔ `KRL-FL-001` FR-AI-002 | Đúng bộ 7 danh mục: `administrative`, `insurance`, `tax`, `housing`, `utility`, `school`, `unknown`. |  **Nhất quán 100%** |
| **Mã ngôn ngữ AI** | `KRL-API-001` ↔ `KRL-AI-001` ↔ `KRL-TS-001` | `explanation_language: ja_simple`, tách biệt với `document_language: ja`. |  **Nhất quán 100%** |
| **Model Gemini AI** | `KRL-API-001` §6.3 ↔ `KRL-AI-001` §2 | Cấu hình `GEMINI_MODEL_ID = gemini-3.8-flash`. |  **Nhất quán 100%** |
| **TTL ảnh hóa đơn** | `KRL-API-001` API-IMG-002 ↔ `KRL-TD-001` §7 ↔ `KRL-DATA-001` | Pre-signed URL cấp với TTL đúng 5 phút (300 giây). |  **Nhất quán 100%** |
| **Push Notification** | Baseline B5 ↔ `KRL-TD-001` ↔ `KRL-API-001` | FCM, 09:00 JST, 3 ngày/1 ngày trước hạn; quá hạn chỉ in-app; token trong `user_devices`. |  **Nhất quán 100%** |
| **Màn hình AI & ToDo** | `KRL-AI-001` ↔ `KRL-SF-001-v0.2` ↔ `KRL-SF-002` | `SCR-DOC-001/002`, `SCR-AI-001`, `MOD-AI-001`, `MOD-TODO-001`. |  **Nhất quán 100%** |

---

## 4. MÔ PHỎNG KHẢ NĂNG TRIỂN KHAI THỰC TẾ CÁC LUỒNG MVP

Đơn vị kiểm toán thực hiện mô phỏng phân rã khả năng viết mã lệnh của các kỹ sư phát triển:

```text
┌────────────────────────────────────────────────────────────────────────┐
│                   IMPLEMENTATION READINESS MATRIX                      │
├───────────────────────────────────┬───────────────┬────────────────────┤
│ Phân vùng chức năng               │ Trạng thái    │ Điều kiện ràng buộc│
├───────────────────────────────────┼───────────────┼────────────────────┤
│ 1. Database Migrations (Supabase) │ IMPLEMENTABLE │ Chuẩn 7 categories │
│ 2. Auth Module (Register/Login)   │ IMPLEMENTABLE │ display_name: NULL │
│ 3. Camera Document Capture UI     │ IMPLEMENTABLE │ Local memory only  │
│ 4. Client Image Quality Gate      │ ⛔ BLOCKED    │ Cần xong Spike E1  │
│ 5. AI Gemini Backend Adapter      │ IMPLEMENTABLE │ gemini-3.8-flash   │
│ 6. Full Translation On-demand     │ GATED         │ Đo độ trễ payload  │
│ 7. Review & Candidate Save UI     │ IMPLEMENTABLE │ SCR-AI-001/MOD-TODO│
│ 8. ToDo List & Detail CRUD        │ IMPLEMENTABLE │ Dùng Mock API/DB   │
│ 9. Invoice Image Private Storage  │ IMPLEMENTABLE │ TTL 5 phút         │
│ 10. Dashboard & Monthly Expense   │ IMPLEMENTABLE │ Thống kê theo tháng│
│ 11. Push Notification Backend     │ GATED         │ Chờ Firebase setup │
│ 12. AWS EC2 CloudFormation        │ ⛔ BLOCKED    │ Template chưa tạo  │
└───────────────────────────────────┴───────────────┴────────────────────┘
```

---

## 5. TÍNH TOÁN LẠI ĐIỂM SỐ CHẤT LƯỢNG HỆ THỐNG

Điểm số được tính toán lại một cách minh bạch, số học chính xác tuyệt đối, phản ánh đúng tình trạng thiết kế hiện tại:

| Tiêu chí đánh giá cốt lõi | Trọng số | Điểm R1 | Điểm R2 | Điểm quy đổi R2 | Căn cứ chấm điểm kỹ thuật |
|---|---:|---:|---:|---:|---|
| **1. Requirement completeness** | 15% | 75 | **88** | 13.20 / 15.00 | `KRL-FL-001` v0.4 có 16 FR và 90 AC tiếng Nhật, nhưng trạng thái còn là `Draft（受入条件案）`. |
| **2. System flow & logic** | 15% | 84 | **88** | 13.20 / 15.00 | `KRL-SQ-001` v0.1 có 5 sơ đồ tuần tự Mermaid chuẩn, nhưng trạng thái render ghi nhận `NOT RUN`. |
| **3. Screen design & UX** | 10% | 80 | **88** | 8.80 / 10.00 | Dọn dẹp hết mã màn hình ma; quy định rõ modal `MOD-AI-001` và `MOD-TODO-001`. Tồn tại 2 file Screen list. |
| **4. Database & data lifecycle** | 15% | 88 | **92** | 13.80 / 15.00 | Chốt đúng 7 categories, quản lý token trong `user_devices`, index server purge 5 phút, giữ payment khi xóa ToDo. |
| **5. API & AI contract** | 15% | 78 | **90** | 13.50 / 15.00 | `API-DOC-005` dịch on-demand, model `gemini-3.8-flash`, `ja_simple`, đổi Wareki. Chưa đo độ trễ/payload dài thực tế. |
| **6. Security & privacy** | 10% | 92 | **94** | 9.40 / 10.00 | TTL signed URL 5 phút (300s), token mã hóa HMAC, che giấu PII trong log, kiểm tra quyền sở hữu owner. |
| **7. Notification & payment** | 5% | 68 | **86** | 4.30 / 5.00 | Chốt FCM HTTP v1, gửi 09:00 JST lúc 3 ngày/1 ngày trước hạn, quá hạn chỉ in-app. `API-PAY-001/002` độc lập. Chưa test native. |
| **8. Deployment feasibility** | 5% | 50 | **58** | 2.90 / 5.00 | `KRL-INF-001` v0.1 chốt 1 EC2, nhưng CloudFormation template `NOT STARTED`, VPC/Instance/Domain còn `TBD`. |
| **9. Testability & consistency** | 10% | 86 | **88** | 8.80 / 10.00 | `KRL-TS-001` v0.3 đã nối trace test case, nhưng E1 chưa chạy, Mock Gemini chưa thực thi, PDF chưa cập nhật. |
| **TỔNG ĐIỂM CHẤT LƯỢNG** | **100%** | **80.45** | **87.90** | **87.90 / 100** | **ĐẠT MỨC KHẢ THI CÓ ĐIỀU KIỆN (TĂNG +7.45 ĐIỂM)** |

$$\text{Tổng điểm} = 13.20 + 13.20 + 8.80 + 13.80 + 13.50 + 9.40 + 4.30 + 2.90 + 8.80 = \mathbf{87.90} / 100$$

---

## 6. HƯỚNG DẪN THỰC THI THỬ NGHIỆM KỸ THUẬT (TECHNICAL SPIKE E1)

Để mở khóa phân vùng kiểm tra chất lượng ảnh (`FR-DOC-002`), nhóm phát triển cần thực hiện Spike E1 theo đúng quy trình sau:

```text
┌────────────────────────────────────────────────────────────────────────┐
│                   TECHNICAL SPIKE E1 — CHỈ DẪN KỸ THUẬT                │
├────────────────────────────────────────────────────────────────────────┤
│ 1. Chuẩn bị tập dữ liệu ảnh mẫu (50 ảnh giấy tờ Nhật Bản thực tế):    │
│    - 20 ảnh đạt chuẩn: Đầy đủ sáng, chữ rõ, không bị nghiêng.          │
│    - 10 ảnh mờ (Motion Blur / Out of Focus) do rung tay.               │
│    - 10 ảnh thiếu sáng (< 40 Lux) chụp trong phòng tối.                │
│    - 10 ảnh lóa sáng do phản xạ ánh đèn trần trên bề mặt giấy bóng.    │
│                                                                        │
│ 2. Thiết bị thử nghiệm mục tiêu:                                       │
│    - Ít nhất 1 thiết bị Android tầm trung (RAM 4GB, chip tầm trung).   │
│    - Ít nhất 1 thiết bị iOS (iPhone 11 trở lên).                       │
│                                                                        │
│ 3. Chỉ số kỹ thuật bắt buộc đạt được:                                  │
│    - Thời gian tính toán trên máy: < 300ms mỗi trang ảnh.              │
│    - Tỷ lệ từ chối sai (False Reject Rate - ảnh rõ bị báo mờ): < 5%.   │
│    - Tỷ lệ chấp nhận nhầm (False Accept Rate - ảnh hỏng lọt qua): < 10%│
│                                                                        │
│ 4. Sản phẩm bàn giao của Spike:                                        │
│    - Bộ tham số ngưỡng số học thực tế được nhóm ký duyệt.              │
│    - Mã nguồn Native Module / Image processing bridge hoạt động tốt.   │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 7. KẾT LUẬN KIẾN TRÚC VÀ LỘ TRÌNH TRIỂN KHAI CHO NHÓM

### 7.1 Kết luận cuối cùng (Architectural Verdict)
Hệ thống KuraLife đạt kết luận:
### **`CONDITIONALLY_READY` (ĐỦ ĐIỀU KIỆN TRIỂN KHAI CÓ ĐIỀU KIỆN RÀNG BUỘC THEO MODULE)**

Chất lượng thiết kế đã có bước tiến rõ rệt (tăng từ **80.45** lên **87.90 / 100**). Các mâu thuẫn cốt lõi về mã ngôn ngữ (`ja_simple`), danh mục nghiệp vụ (7 categories), vòng đời ToDo/Payment, và quy chuẩn Push notification (3 ngày/1 ngày, 09:00 JST) đã được giải quyết đồng bộ ở mức tài liệu thiết kế.

### 7.2 Lộ trình hành động an toàn cho nhóm ASIA UNITY

1. **GIAI ĐOẠN 1: TRIỂN KHAI CÁC MODULE ĐÃ MỞ KHÓA (Tuần 1)**
   - **Database / Backend:** Tạo Migration trên Supabase theo [`KRL-TD-001`](../../sekkeisho/KRL-TD-001-table-definition.md) v0.7 với đúng 7 categories; viết API Auth, ToDo CRUD, và Adapter kết nối Gemini model `gemini-3.8-flash`.
   - **Mobile Frontend:** Dựng giao diện Đăng ký / Đăng nhập (`SCR-AUTH-001`, `002`), Dashboard (`SCR-HOME-001`), Danh sách ToDo (`SCR-TODO-001`), và Camera chụp ảnh nhiều trang (`SCR-DOC-001`).
2. **GIAI ĐOẠN 2: THỰC THI THỬ NGHIỆM KỸ THUẬT SONG SONG (Tuần 1 - Tuần 2)**
   - Kỹ sư Mobile thực hiện **Spike E1** để xác định ngưỡng kiểm tra chất lượng ảnh trước khi tích hợp vào `SCR-DOC-002`.
   - Kỹ sư Backend đo kiểm độ trễ dịch toàn văn on-demand `API-DOC-005`.
3. **GIAI ĐOẠN 3: HOÀN THIỆN HỒ SƠ ĐỒ ÁN VÀ HẠ TẦNG (Trước khi Release)**
   - Thống nhất quyết định D5 và tạo file CloudFormation template `infrastructure/kuralife-ec2-stack.yml`.
   - Trình giáo viên hướng dẫn ký duyệt 90 tiêu chí nghiệm thu tiếng Nhật trong `KRL-FL-001`.
   - Kiểm tra render visual của các sơ đồ Sequence Diagram trong `KRL-SQ-001` và biên dịch lại toàn bộ tài liệu PDF trong `sekkeisho/pdf/`.

---
*Báo cáo được lập bởi Senior Software Architect & Technical Lead Reviewer cho dự án KuraLife.*
