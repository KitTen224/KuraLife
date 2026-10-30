# KURALIFE — BẢNG THEO DÕI VÀ KHẮC PHỤC KHIẾM KHUYẾT THIẾT KẾ (FINDINGS)
## ĐỢT 1: PRE-IMPLEMENTATION READINESS REVIEW (ROUND 01)

- **Dự án:** KuraLife (クラライフ)
- **Nhóm thực hiện:** ASIA UNITY
- **Ngày phát hành:** 2026-10-30
- **Trạng thái:** ACTIVE / REMEDIATION REQUIRED
- **Mục tiêu:** Khắc phục triệt để các lỗi P0 và P1 trước khi bắt đầu lập trình.

---

## 1. TỔNG HỢP MỨC ĐỘ NGHIÊM TRỌNG

| Mức độ nghiêm trọng | Số lượng | Tác động khi triển khai | Yêu cầu xử lý |
|---|:---:|---|---|
| **P0 (Blocker)** | **4** | Gây tắc nghẽn luồng xử lý cốt lõi, thiếu API/Schema, đứt gãy giao tiếp Client - Server. | **BẮT BUỘC SỬA 100% TRƯỚC KHI CODE** |
| **P1 (Major)** | **5** | Thiếu đặc tả quan trọng, lệch danh mục nghiệp vụ, thiếu thiết kế hạ tầng, thiếu hồ sơ nộp bài. | **BẮT BUỘC SỬA TRƯỚC KHI TÍCH HỢP HỆ THỐNG** |
| **P2 (Minor)** | **4** | Thiếu chi tiết xử lý cục bộ, rủi ro lệch định dạng ngày hoặc link hết hạn. | Xử lý trong quá trình hoàn thiện thiết kế chi tiết. |
| **P3 (Improvement)** | **1** | Cải tiến quản trị tài liệu và đồng bộ repo offline. | Khắc phục trước khi bàn giao đợt 1. |

---

## 2. DANH SÁCH CHI TIẾT CÁC KHIẾM KHUYẾT CẦN XỬ LÝ

### [FINDING-01] [P0 / BLOCKER] ĐỨT GÃY CHỨC NĂNG BẢN DỊCH HOÀN CHỈNH: THIẾU TRƯỜNG DỮ LIỆU TRONG AI SCHEMA VÀ THIẾU API DỊCH TOÀN VĂN

- **File / Heading / ID liên quan:**
  - `sekkeisho/KRL-SF-001-screen-list-v0.2.md`: Dòng 117 (`MOD-AI-001` 全文翻訳 Modal)
  - `sekkeisho/KRL-UL-001-screen-layout.md`: Mục 4.10 (Component `originalText`, `translatedText`)
  - `sekkeisho/KRL-AI-001-ai-contract.md`: Mục 6.4 (Required JSON output schema)
  - `sekkeisho/KRL-API-001-api-design.md`: Mục 5 & Mục 6 (Interface list & API details)
- **Bằng chứng cụ thể:**
  - `MOD-AI-001` được thiết kế có component `translatedText` để xem bản dịch hoàn chỉnh.
  - Tuy nhiên, schema JSON trong `KRL-AI-001` mục 6.4 **hoàn toàn không có trường nào chứa bản dịch toàn văn**:
    ```json
    {
      "schema_version": "kuralife-ai-result-v1",
      "document_summary": "string",
      "document_language": "ja",
      "category": "administrative|insurance|tax|unknown",
      "importance": "high|medium|low|unknown",
      "candidates": [...],
      "warnings": ["string"]
    }
    ```
  - Trong `KRL-API-001`, `API-DOC-002` (`GET /analysis-sessions/{id}`) chỉ trả về `summary` và `candidates`. Không có trường `full_translation` và không có endpoint dịch riêng biệt.
- **Hậu quả khi triển khai:** Lập trình viên Frontend dựng xong Modal `MOD-AI-001` nhưng không có dữ liệu để hiển thị; người dùng bấm nút xem bản dịch sẽ bị lỗi hoặc màn hình trắng.
- **Hành động khắc phục (Action Item):**
  1. Thêm trường `full_translation: string` vào root JSON schema của `KRL-AI-001`.
  2. Bổ sung trường `full_translation` vào DTO trả về của `API-DOC-002` trong `KRL-API-001`.
  3. Cập nhật prompt hướng dẫn Gemini dịch toàn văn song song với trích xuất ToDo.
- **Tiêu chí nghiệm thu (Acceptance Criteria):** Schema JSON và response `API-DOC-002` có trường `full_translation` liên kết trực tiếp với UI `MOD-AI-001`.

---

### [FINDING-02] [P0 / BLOCKER] MÂU THUẪN MÃ MÀN HÌNH AI GIỮA TÀI LIỆU AI VÀ TOÀN BỘ CÁC THIẾT KẾ GIAO DIỆN KHÁC

- **File / Heading / ID liên quan:**
  - `sekkeisho/KRL-AI-001-ai-contract.md`: Mục 10 (Traceability table, dòng 276-282)
  - `sekkeisho/KRL-SF-001-screen-list-v0.2.md`: Mục 4
  - `sekkeisho/KRL-SF-002-screen-flow.md`: Toàn văn
  - `sekkeisho/KRL-UL-001-screen-layout.md`: Mục 3 & Mục 4
- **Bằng chứng cụ thể:**
  - Bảng Traceability của `KRL-AI-001` viện dẫn các màn hình: `SCR-AI-001`, `SCR-AI-002`, `SCR-AI-003`, `SCR-AI-004`.
  - Trong khi đó, toàn bộ hệ thống chuẩn hóa màn hình chụp và xử lý gồm:
    * `SCR-DOC-001`: Chụp giấy tờ
    * `SCR-DOC-002`: Xem lại trang / chọn ngôn ngữ / gửi AI
    * `SCR-AI-001`: Kết quả phân tích AI
    * `MOD-TODO-001`: Bottom sheet xác nhận ToDo
    * **Hoàn toàn KHÔNG TỒN TẠI các màn hình `SCR-AI-002`, `SCR-AI-003`, `SCR-AI-004`**.
- **Hậu quả khi triển khai:** Lập trình viên AI, Backend và Mobile hiểu sai cấu trúc màn hình; QA không thể viết E2E test truy vết đúng ID.
- **Hành động khắc phục (Action Item):**
  - Chỉnh sửa bảng Mục 10 trong `KRL-AI-001-ai-contract.md` sang đúng mã chuẩn: `SCR-DOC-001`, `SCR-DOC-002`, `SCR-AI-001`, `MOD-TODO-001`.
- **Tiêu chí nghiệm thu (Acceptance Criteria):** Không còn bất kỳ file nào trong workspace chứa chuỗi `SCR-AI-002`, `SCR-AI-003`, `SCR-AI-004`.

---

### [FINDING-03] [P0 / BLOCKER] THIẾU HOÀN TOÀN ĐẶC TẢ HẠ TẦNG PUSH NOTIFICATION

- **File / Heading / ID liên quan:**
  - `2026-10-28_kuralife-design-baseline.md`: Dòng 302 (`TBD: Kênh truyền notification cụ thể`)
  - `sekkeisho/KRL-FL-001-function-list.md`: Dòng 66
  - `sekkeisho/KRL-API-001-api-design.md`: Dòng 308 (`Push transport... TBD`)
  - `sekkeisho/KRL-SF-002-screen-flow.md`: Dòng 268 (`After overdueはTBD`)
- **Bằng chứng cụ thể:**
  - Hệ thống định nghĩa bảng `user_devices` và `notification_deliveries`.
  - Tuy nhiên, **chưa chọn Push Provider** (FCM hay APNs hay Expo Push).
  - Chưa quy định **thời điểm phát thông báo trong ngày** (mấy giờ JST?).
  - Chưa chốt hành vi gửi thông báo khi task đã quá hạn (`overdue`).
- **Hậu quả khi triển khai:** Backend không thể viết Job dispatch notification; Mobile không biết tích hợp SDK nào. Luồng 7 (Deadline & Notification) bị chặn hoàn toàn.
- **Hành động khắc phục (Action Item):**
  1. Chọn Firebase Cloud Messaging (FCM) làm hạ tầng Push Gateway cho cả iOS và Android.
  2. Chọn package React Native: `@react-native-firebase/messaging`.
  3. Quy định giờ bắn thông báo tự động: `09:00:00 Asia/Tokyo` vào ngày `due_at - 3` và `due_at - 1`.
  4. Quy định chính sách quá hạn: MVP chỉ hiển thị cờ cảnh báo trên giao diện, không spam push notification.
- **Tiêu chí nghiệm thu (Acceptance Criteria):** FCM, package mobile, giờ gửi `09:00 JST` và quy tắc overdue được ghi nhận chính thức vào `KRL-API-001` và `KRL-DATA-001`.

---

### [FINDING-04] [P0 / BLOCKER] THIẾU ĐẶC TẢ THUẬT TOÁN VÀ THƯ VIỆN KIỂM TRA CHẤT LƯỢNG ẢNH

- **File / Heading / ID liên quan:**
  - `kikakusho/KuraLife.docx`: Mục 6.1 (`※ 実際に検出できる項目と精度は、技術検証を行って決定します`)
  - `2026-10-28_kuralife-design-baseline.md`: Dòng 169 (`React Native対応の画像処理技術を調査 TBD`)
  - `sekkeisho/KRL-SF-001-screen-list-v0.2.md`: Dòng 177 (`技術的な検出項目と閾値は画像処理の技術検証で決める TBD`)
  - `sekkeisho/KRL-TS-001-test-specification.md`: Dòng 116 (`TC-DOC-004`)
- **Bằng chứng cụ thể:**
  - 企画書 xác định kiểm tra chất lượng ảnh (mờ, tối, nghiêng, lóa) là tính năng cốt lõi tạo nên sự khác biệt của KuraLife so với ChatGPT.
  - Tuy nhiên, toàn bộ sekkeisho không chỉ định bất kỳ thư viện (OpenCV, TensorFlow Lite?), giải thuật hay ngưỡng giá trị số học nào.
- **Hậu quả khi triển khai:** Lập trình viên phụ trách xử lý ảnh (Thành viên 3) và Frontend (Thành viên 2) không thể code màn hình `SCR-DOC-002`. Luồng 3 bị chặn hoàn toàn.
- **Hành động khắc phục (Action Item):**
  - Thực hiện một Technical Spike (**`NEEDS EXPERIMENT`**) để chốt:
    * Thư viện: `react-native-fast-opencv` hoặc Native Module bridge.
    * Giải thuật kiểm tra mờ: Laplacian Variance (ngưỡng: < 100 -> Mờ).
    * Giải thuật kiểm tra ánh sáng: Phân bố Luminance trung bình (< 40 -> Quá tối; > 220 -> Cháy sáng/Lóa).
    * Ngưỡng phân loại trạng thái: `OK`, `注意` (Cảnh báo), `NG` (Chặn gửi, bắt chụp lại).
- **Tiêu chí nghiệm thu (Acceptance Criteria):** Bảng thông số giải thuật và ngưỡng kiểm tra được tích hợp vào `KRL-UL-001` và `KRL-TS-001` kèm code mẫu spike.

---

### [FINDING-05] [P1 / MAJOR] BẢNG MASTER DANH MỤC BỎ QUÊN CÁC LOẠI GIẤY TỜ SINH HOẠT TỪ 企画書

- **File / Heading / ID liên quan:**
  - `kikakusho/KuraLife.docx`: Mục 6.3 & Mục 6.10
  - `sekkeisho/KRL-TD-001-table-definition.md`: Dòng 85 (Seed data bảng `categories`)
  - `sekkeisho/KRL-DATA-001-data-design.md`: Dòng 60
  - `sekkeisho/KRL-AI-001-ai-contract.md`: Dòng 152
- **Bằng chứng cụ thể:**
  - 企画書 xác định phạm vi xử lý: Tiền nhà (`住居・家賃`), điện/gas/nước (`公共料金`), trường học (`学校`).
  - Trong `KRL-TD-001` và `KRL-AI-001`, seed bảng `categories` và enum prompt chỉ có 4 mã: `administrative`, `insurance`, `tax`, `unknown`.
- **Hậu quả khi triển khai:** Hóa đơn tiền điện, tiền nước, tiền nhà thực tế không thể lưu đúng danh mục trong DB hoặc bị AI phân loại sai thành `unknown`/`tax`.
- **Hành động khắc phục (Action Item):**
  - Mở rộng seed data bảng `categories` trong `KRL-TD-001` và enum trong `KRL-AI-001`:
    * `administrative`: 行政 (Hành chính)
    * `insurance`: 保険 (Bảo hiểm)
    * `tax`: 税金 (Thuế)
    * `housing`: 住居・家賃 (Nhà ở & Tiền nhà)
    * `utility`: 公共料金 (Điện, nước, gas)
    * `school`: 学校関係 (Trường học)
    * `unknown`: 分類不明 (Chưa rõ phân loại)
- **Tiêu chí nghiệm thu (Acceptance Criteria):** Bảng `categories` và prompt AI chứa đầy đủ 7 mã danh mục.

---

### [FINDING-06] [P1 / MAJOR] MÂU THUẪN MÃ NGÔN NGỮ TIẾNG NHẬT GIỮA API VALIDATOR VÀ AI CONTRACT

- **File / Heading / ID liên quan:**
  - `sekkeisho/KRL-API-001-api-design.md`: Dòng 208 (`explanation_language: ja_simple, vi, my, ne, id, km`)
  - `sekkeisho/KRL-AI-001-ai-contract.md`: Dòng 111 (`ja, vi, my, ne, id, or km`)
  - `sekkeisho/KRL-TS-001-test-specification.md`: Dòng 124 (`TC-AI-001`)
- **Bằng chứng cụ thể:**
  - `KRL-API-001` yêu cầu `ja_simple`.
  - `KRL-AI-001` và `KRL-TS-001` yêu cầu `ja`.
- **Hậu quả khi triển khai:** Client gửi `ja` sẽ bị API từ chối với mã lỗi `422 VALIDATION_ERROR`.
- **Hành động khắc phục (Action Item):** Thống nhất dùng chuỗi `ja_simple` xuyên suốt toàn bộ API, AI Prompt, Test Case và DB Profile.
- **Tiêu chí nghiệm thu (Acceptance Criteria):** Enum `explanation_language` ở mọi tài liệu đều là: `ja_simple`, `vi`, `my`, `ne`, `id`, `km`.

---

### [FINDING-07] [P1 / MAJOR] THIẾU HOÀN TOÀN THIẾT KẾ HẠ TẦNG VÀ TEMPLATE CLOUDFORMATION

- **File / Heading / ID liên quan:**
  - `2026-10-28_kuralife-design-baseline.md`: Dòng 61-62, 260-268
  - Toàn bộ thư mục `sekkeisho/` (chưa có tài liệu hạ tầng)
- **Bằng chứng cụ thể:**
  - Không có file `KRL-INF-001`, không có file template `.yaml` CloudFormation nào trong workspace.
- **Hậu quả khi triển khai:** Thành viên 4 không thể dựng hạ tầng AWS tự động; phải cấu hình tay trên AWS Console, vi phạm baseline.
- **Hành động khắc phục (Action Item):**
  1. Viết tài liệu `sekkeisho/KRL-INF-001-infrastructure-design.md`.
  2. Tạo template CloudFormation chuẩn hóa `infrastructure/kuralife-ec2-stack.yml` (EC2 t4g.small, Ubuntu 24.04, Nginx, PHP 8.3, Supervisor worker, Security Group).
- **Tiêu chí nghiệm thu (Acceptance Criteria):** File template CloudFormation tồn tại và pass lệnh `aws cloudformation validate-template`.

---

### [FINDING-08] [P1 / MAJOR] THIẾU TÀI LIỆU BIỂU ĐỒ TRÌNH TỰ (SEQUENCE DIAGRAM) THEO MẪU TRƯỜNG

- **File / Heading / ID liên quan:**
  - `school_templates/シーケンス図テンプレート(サンプル).xlsx`
  - `2026-10-28_kuralife-design-baseline.md`: Dòng 142
- **Bằng chứng cụ thể:**
  - Trong `sekkeisho/` chỉ có sơ đồ khối flowchart, chưa có biểu đồ tuần tự `KRL-SQ-001` mô tả tương tác bất đồng bộ thời gian thực giữa Mobile, API, Queue, Gemini, DB và Storage.
- **Hậu quả khi triển khai:** Thiếu hồ sơ nộp tốt nghiệp bắt buộc của trường; dev không nắm được cơ chế polling/queue.
- **Hành động khắc phục (Action Item):**
  - Soạn thảo `sekkeisho/KRL-SQ-001-sequence-diagram.md` với 4 biểu đồ tuần tự Mermaid:
    1. Chụp ảnh -> Phân tích AI bất đồng bộ -> Lưu ToDo.
    2. Lỗi AI lần 1 & lần 2 -> Retry -> Giữ ảnh tạm.
    3. Lưu ảnh hóa đơn độc lập -> Xử lý lỗi riêng biệt.
    4. Xóa tài khoản cascade.
- **Tiêu chí nghiệm thu (Acceptance Criteria):** File `KRL-SQ-001` được tạo và hiển thị đúng chuẩn Mermaid sequence diagram.

---

### [FINDING-09] [P1 / MAJOR] THIẾU TIÊU CHÍ NGHIỆM THU TIẾNG NHẬT TRONG `KRL-FL-001`

- **File / Heading / ID liên quan:**
  - `sekkeisho/KRL-FL-001-function-list.md`: Toàn văn (chỉ có 68 dòng)
  - `drafts/KRL-FL-001_function-list.md`: Toàn văn (377 dòng)
- **Bằng chứng cụ thể:**
  - File nộp chính thức `sekkeisho/KRL-FL-001` bị lược bỏ toàn bộ Acceptance Criteria `AC-xxx` (chỉ có bảng tóm tắt 16 dòng).
- **Hậu quả khi triển khai:** Giáo viên chấm điểm và QA thiếu căn cứ nghiệm thu chính thức bằng tiếng Nhật.
- **Hành động khắc phục (Action Item):**
  - Cập nhật `sekkeisho/KRL-FL-001` lên v0.2, chuyển ngữ toàn bộ hệ thống tiêu chí nghiệm thu `AC-AUTH-001-01` đến `AC-PAY-002-07` sang tiếng Nhật.
- **Tiêu chí nghiệm thu (Acceptance Criteria):** `sekkeisho/KRL-FL-001` có đầy đủ các mục tiêu chí nghiệm thu chi tiết cho 16 FRs.

---

### [FINDING-10] [P2 / MINOR] THIẾU QUY TẮC CHUYỂN ĐỔI NIÊN HIỆU NHẬT BẢN (WAREKI)

- **File / Heading / ID liên quan:** `sekkeisho/KRL-AI-001-ai-contract.md` (Dòng 154, 219)
- **Bằng chứng:** Giấy tờ bảo hiểm Shiyakusho dùng `令和8年10月31日`, nhưng prompt chỉ yêu cầu `YYYY-MM-DD` mà không hướng dẫn chuyển đổi Reiwa.
- **Hành động khắc phục:** Bổ sung rule chuyển đổi Reiwa (Năm Dương lịch = 2018 + Năm Reiwa) vào System Instruction và parser.

---

### [FINDING-11] [P2 / MINOR] CHƯA ĐỊNH NGHĨA TTL VÀ API LẤY URL XEM ẢNH HÓA ĐƠN TRÊN DASHBOARD

- **File / Heading / ID liên quan:** `sekkeisho/KRL-API-001-api-design.md` (Dòng 167-172)
- **Bằng chứng:** Ảnh lưu trong Private Bucket cần signed URL để xem, nhưng API chưa quy định thời gian hết hạn (TTL) của signed URL.
- **Hành động khắc phục:** Quy định TTL là 15 phút và bổ sung endpoint `GET /api/v1/todos/{id}/invoice-image-url`.

---

### [FINDING-12] [P2 / MINOR] ĐIỂM ĐIỀU HƯỚNG SAU KHI XỬ LÝ TOÀN BỘ CANDIDATE BỊ ĐÁNH DẤU LÀ TBD

- **File / Heading / ID liên quan:** `sekkeisho/KRL-SF-002-screen-flow.md` (Dòng 227, 344)
- **Bằng chứng:** Dòng 344 đánh dấu `TBD: 全Candidate処理後の遷移先`.
- **Hành động khắc phục:** Chốt quy tắc: Nếu có ít nhất 1 ToDo được lưu -> Điều hướng sang `SCR-TODO-001`; nếu bỏ qua toàn bộ -> Điều hướng về `SCR-HOME-001`.

---

### [FINDING-13] [P2 / MINOR] THIẾU CƠ CHẾ XÓA VÀ CHỈNH SỬA ĐỘC LẬP PAYMENT RECORD

- **File / Heading / ID liên quan:** `sekkeisho/KRL-API-001-api-design.md`, `sekkeisho/KRL-TD-001-table-definition.md`
- **Bằng chứng:** Bảng `payment_records` không có cột soft-delete và API không có endpoint xóa độc lập Payment record.
- **Hành động khắc phục:** Làm rõ quy tắc nghiệp vụ trong `KRL-DATA-001`: Payment record luôn gắn liền với ToDo; việc xóa hoặc sửa khoản thanh toán được thực hiện thông qua ToDo liên kết.

---

### [FINDING-14] [P3 / IMPROVEMENT] WBS DỰ ÁN CHỈ LƯU LINK NOTION

- **File / Heading / ID liên quan:** `ASIA_UNITY_WBS.txt`
- **Bằng chứng:** Workspace chỉ có 1 link Notion bên ngoài, chưa có bản đóng băng WBS offline.
- **Hành động khắc phục:** Export bảng WBS từ Notion sang Markdown `KRL-WBS-001.md` hoặc Excel mẫu của trường để lưu trữ nội bộ.
