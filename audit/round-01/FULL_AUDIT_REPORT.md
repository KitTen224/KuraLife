# KURALIFE — BÁO CÁO KIỂM TOÁN THIẾT KẾ TOÀN DIỆN (FULL DESIGN AUDIT)
## ĐỢT 1: PRE-IMPLEMENTATION READINESS REVIEW (ROUND 01)

- **Dự án:** KuraLife (クラライフ) — Ứng dụng hỗ trợ người nước ngoài hiểu giấy tờ sinh hoạt và quản lý công việc tại Nhật Bản
- **Nhóm thực hiện:** ASIA UNITY
- **Ngày kiểm toán:** 2026-10-30
- **Phiên kiểm toán:** Round 01 — Đánh giá tính khả thi và mức độ sẵn sàng triển khai mã nguồn
- **Vai trò kiểm toán:** Senior Software Architect, Technical Lead, QA Architect, Security Reviewer, System Design Auditor

---

## A. EXECUTIVE VERDICT (KẾT LUẬN ĐIỀU HÀNH)

### 1. Kết luận chính thức
**`CONDITIONALLY_READY` (CHƯA ĐỦ ĐIỀU KIỆN SẴN SÀNG TRIỂN KHAI TOÀN DIỆN — CHỈ ĐƯỢC PHÉP TRIỂN KHAI THỬ NGHIỆM MỘT SỐ MODULE ĐỘC LẬP).**

Hệ thống **CHƯA ĐẠT** tiêu chuẩn sẵn sàng triển khai mã nguồn toàn diện (`READY_TO_IMPLEMENT`). 
- **Không có bất kỳ tiêu chí cốt lõi nào đạt ngưỡng tối thiểu 95/100.**
- Tồn tại **4 lỗi mức độ P0 (Blocker)** và **5 lỗi mức độ P1 (Major)** làm đứt gãy luồng xử lý thực tế giữa Frontend, Backend và AI Provider.
- 3 trong số 12 luồng nghiệp vụ cốt lõi bị đánh giá là **`BLOCKED`** (bị chặn hoàn toàn, lập trình viên không thể code chính xác theo đặc tả hiện tại nếu không tự suy đoán).

### 2. Điểm đánh giá chất lượng thiết kế theo trọng số

| Tiêu chí đánh giá | Trọng số | Điểm đạt được (/100) | Điểm quy đổi trọng số | Đánh giá đạt chuẩn (≥95/100) |
|---|---:|---:|---:|:---:|
| 1. Requirement completeness | 15% | **75 / 100** | 11.25 / 15.00 | **KHÔNG ĐẠT** |
| 2. System flow & logic | 15% | **84 / 100** | 12.60 / 15.00 | **KHÔNG ĐẠT** |
| 3. Screen design & UX | 10% | **80 / 100** | 8.00 / 10.00 | **KHÔNG ĐẠT** |
| 4. Database & data lifecycle | 15% | **88 / 100** | 13.20 / 15.00 | **KHÔNG ĐẠT** |
| 5. API & AI contract | 15% | **78 / 100** | 11.70 / 15.00 | **KHÔNG ĐẠT** |
| 6. Security & privacy | 10% | **92 / 100** | 9.20 / 10.00 | **KHÔNG ĐẠT** |
| 7. Notification & payment | 5% | **68 / 100** | 3.40 / 5.00 | **KHÔNG ĐẠT** |
| 8. Deployment feasibility | 5% | **50 / 100** | 2.50 / 5.00 | **KHÔNG ĐẠT** |
| 9. Testability & consistency | 10% | **86 / 100** | 8.60 / 10.00 | **KHÔNG ĐẠT** |
| **TỔNG ĐIỂM HỆ THỐNG** | **100%** | — | **80.45 / 100** | **KHÔNG ĐẠT** |

### 3. Thống kê khiếm khuyết kỹ thuật (Findings Count)
- **P0 (Blocker):** **4 lỗi** (Đứt gãy API/AI dịch toàn văn; Mâu thuẫn mã màn hình AI; Thiếu toàn bộ hạ tầng Push Notification; Thiếu thuật toán và thư viện kiểm tra chất lượng ảnh).
- **P1 (Major):** **5 lỗi** (Mất danh mục giấy tờ thực tế từ 企画書; Lệch mã ngôn ngữ API và AI; Thiếu hoàn toàn CloudFormation và kiến trúc hạ tầng; Thiếu Sequence Diagram chuẩn trường; Tiêu chí nghiệm thu tiếng Nhật chưa hoàn thiện).
- **P2 (Minor):** **4 lỗi** (Thiếu quy tắc chuyển đổi niên hiệu Nhật Bản Wareki; Chưa định nghĩa TTL và API lấy signed URL ảnh hóa đơn; Điểm đến điều hướng sau khi xử lý xong Candidate còn TBD; Thiếu API xóa độc lập Payment record).
- **P3 (Improvement):** **1 lỗi** (WBS chỉ lưu link Notion bên ngoài, chưa có bản đóng băng trong repo).

### 4. Ranh giới triển khai thực tế hiện tại
- **Module ĐƯỢC PHÉP bắt đầu triển khai độc lập (Mock/Sandbox):**
  1. *Database Migrations cốt lõi:* Khởi tạo các bảng `users`, `user_profiles`, `categories`, `importance_levels`, `todos`, `todo_events` trên Supabase PostgreSQL (sau khi cập nhật lại seed data các Category bị thiếu).
  2. *Authentication Backend API & Screens:* `SCR-AUTH-001`, `SCR-AUTH-002`, `API-AUTH-001` đến `004` (Sanctum auth token).
  3. *Camera Capture UI:* `SCR-DOC-001` (chụp ảnh nhiều trang và quản lý danh sách trang cục bộ trên client).
  4. *Dashboard & ToDo CRUD UI:* `SCR-HOME-001`, `SCR-TODO-001`, `MOD-TODO-001` (với dữ liệu mock).
- **Module BỊ CHẶN TUYỆT ĐỐI — KHÔNG ĐƯỢC PHÉP CODE:**
  1. *Luồng Image Quality Check:* Chưa có thư viện client-side hoặc backend heuristic nào được chọn và đo kiểm.
  2. *Luồng Full Translation (`MOD-AI-001`):* Backend và Gemini Output Schema chưa hỗ trợ trường dịch toàn văn.
  3. *Luồng Notification Reminders:* Chưa chọn push transport, chưa định nghĩa giờ gửi và cơ chế gửi khi app đóng.
  4. *Hạ tầng AWS EC2 CloudFormation:* Chưa có bất kỳ template hoặc thông số mạng/bảo mật nào.

---

## B. DOCUMENT INVENTORY (DANH MỤC TÀI LIỆU KIỂM TOÁN)

| STT | File Path | Version | Status | Chức năng / Vai trò | Đã đọc toàn bộ? | Ghi chú & Đánh giá |
|:---:|---|:---:|:---:|---|:---:|---|
| 1 | `kikakusho/KuraLife.docx` | Final (261016) | CONFIRMED | 企画書 chính thức của nhóm (Word) | Đã đọc 100% | Nguồn gốc yêu cầu cốt lõi (5.941 ký tự, 15 mục). |
| 2 | `kikakusho/KuraLife.pdf` | Final (261016) | CONFIRMED | 企画書 bản PDF đối chiếu | Đã đọc 100% | Trùng khớp nội dung bản Word. |
| 3 | `kikakusho/Asia Unity_ワンシート企画書.pdf` | Final | CONFIRMED | One-sheet 企画書 tóm tắt | Đã đọc 100% | Xác nhận định vị cốt lõi 6 bước và 6 mục tiêu đánh giá. |
| 4 | `2026-10-28_kuralife-design-baseline.md` | v0.2 (2026-10-30) | BASELINE | Quyết định đã chốt & lộ trình phase | Đã đọc 100% | Nguồn tham chiếu kỹ thuật và quy tắc quản lý TBD. |
| 5 | `AGENT.md` | 2026-10-30 | GOVERNANCE | Quy chế vận hành và nguyên tắc thiết kế | Đã đọc 100% | Quy định cấu trúc sekkeisho, format bảng và PDF. |
| 6 | `sekkeisho/KRL-FL-001-function-list.md` | v0.1 (2026/10/28) | Draft (Nộp bài) | Danh mục chức năng tiếng Nhật | Đã đọc 100% | Quá ngắn gọn (68 dòng), thiếu Acceptance Criteria. |
| 7 | `drafts/KRL-FL-001_function-list.md` | v0.1 (2026-10-28) | DRAFT | Danh mục chức năng tiếng Việt | Đã đọc 100% | Đầy đủ 16 FRs và Acceptance Criteria chi tiết (377 dòng). |
| 8 | `sekkeisho/KRL-SF-001-screen-list.md` | v0.1 (2026/10/28) | Superseded | Danh mục màn hình tiếng Nhật v0.1 | Đã đọc 100% | 123 dòng, bản sơ khai. |
| 9 | `sekkeisho/KRL-SF-001-screen-list-v0.2.md` | v0.2 (2026/10/30) | Active Baseline | Danh mục màn hình tiếng Nhật v0.2 | Đã đọc 100% | Rất chi tiết (403 dòng), chốt routing, UI state, đa trang. |
| 10 | `drafts/KRL-SF-001_screen-list-draft.md` | Draft | DRAFT | Bản thảo danh mục màn hình | Đã đọc 100% | Bản thảo tiếng Việt tương ứng. |
| 11 | `sekkeisho/KRL-SF-002-screen-flow.md` | v0.3 (2026/10/30) | Active Baseline | Luồng màn hình chi tiết (Tiếng Nhật) | Đã đọc 100% | 367 dòng, có 5 biểu đồ Mermaid và Transition Matrix. |
| 12 | `drafts/KRL-SF-002_screen-flow-draft.md` | Draft | DRAFT | Bản thảo luồng màn hình tiếng Việt | Đã đọc 100% | 473 dòng, chi tiết các case phục hồi lỗi. |
| 13 | `sekkeisho/KRL-UL-001-screen-layout.md` | v0.2 (2026/10/30) | Active Baseline | Bố cục màn hình / Thiết kế cơ bản | Đã đọc 100% | 384 dòng, danh sách component ID của 8 screen, 3 modal. |
| 14 | `drafts/KRL-UL-001_screen-layout-draft.md` | Draft | DRAFT | Bản thảo layout tiếng Việt | Đã đọc 100% | 508 dòng, có ghi chú bố cục chi tiết. |
| 15 | `sekkeisho/KRL-DATA-001-data-design.md` | v0.2 (2026/10/30) | Active Baseline | Thiết kế dữ liệu logic & vòng đời | Đã đọc 100% | 190 dòng, 18 logical entities, vòng đời dữ liệu tạm. |
| 16 | `drafts/KRL-DATA-001_data-design-draft.md` | Draft | DRAFT | Bản thảo thiết kế dữ liệu tiếng Việt | Đã đọc 100% | 419 dòng, phân tích ranh giới durable/transient. |
| 17 | `sekkeisho/KRL-TD-001-table-definition.md` | v0.2 (2026/10/30) | Active Baseline | Định nghĩa bảng vật lý PostgreSQL | Đã đọc 100% | 210 dòng, định nghĩa 18 bảng, constraint, index, seed. |
| 18 | `drafts/KRL-TD-001_table-definition-draft.md` | Draft | DRAFT | Bản thảo bảng vật lý tiếng Việt | Đã đọc 100% | 438 dòng, giải trình chi tiết từng cột. |
| 19 | `sekkeisho/KRL-API-001-api-design.md` | v0.3 (2026/10/30) | Active Baseline | Thiết kế Web API (Laravel) | Đã đọc 100% | 328 dòng, định nghĩa 22 REST endpoints. |
| 20 | `drafts/KRL-API-001_api-design-draft.md` | Draft | DRAFT | Bản thảo Web API tiếng Việt | Đã đọc 100% | 632 dòng, chi tiết Request/Response payload. |
| 21 | `sekkeisho/KRL-AI-001-ai-contract.md` | v0.3 (2026/10/30) | Active Baseline | Thiết kế tích hợp AI Gemini Contract | Đã đọc 100% | 310 dòng, prompt templates, JSON schema, quota gate. |
| 22 | `drafts/KRL-AI-001_ai-contract-draft.md` | Draft | DRAFT | Bản thảo AI contract tiếng Việt | Đã đọc 100% | 307 dòng, tương ứng bản tiếng Nhật. |
| 23 | `sekkeisho/KRL-TS-001-test-specification.md` | v0.3 (2026/10/30) | Active Baseline | Đặc tả kiểm thử (Test Spec) | Đã đọc 100% | 238 dòng, 44 test cases, test data D01-D07. |
| 24 | `drafts/KRL-TS-001_test-spec-draft.md` | Draft | DRAFT | Bản thảo Test spec tiếng Việt | Đã đọc 100% | 76 dòng. |
| 25 | `sekkeisho/KRL-ADR-001-gemini-development-policy.md` | v0.1 (2026/10/30) | Active Baseline | Quyết định kỹ thuật chọn Gemini | Đã đọc 100% | 169 dòng, chính sách 3 giai đoạn và quota 5 req/ngày. |
| 26 | `drafts/KRL-ADR-001_gemini-development-policy-draft.md` | Draft | DRAFT | Bản thảo ADR | Đã đọc 100% | 34 dòng. |
| 27 | `school_templates/` (17 files) | Mẫu trường | TEMPLATE | Template Excel/PPTX/MD của trường | Đã đọc & phân tích | Chuẩn hóa mapping tài liệu và biểu đồ. |
| 28 | `ASIA_UNITY_WBS.txt` | Link | REFERENCE | Trỏ đến WBS trên Notion | Đã đọc 100% | Link ngoài, chưa đóng băng thành file repo. |
| 29 | `debug.log` | Log | LOG | Log Puppeteer khi sinh PDF | Đã đọc 100% | Ghi nhận lỗi renderer đồ họa Vulkan/DNS khi render PDF. |
| 30 | `README.md` | v0.1 | INIT | Tiêu đề dự án | Đã đọc 100% | File 26 bytes UTF-16LE chỉ chứa `# KuraLife`. |

---

## C. CRITICAL FINDINGS (DANH SÁCH LỖI VÀ KHIẾM KHUYẾT QUAN TRỌNG)

Chi tiết cụ thể của từng khiếm khuyết được lưu trữ độc lập tại file [FINDINGS.md](FINDINGS.md). Dưới đây là tóm tắt các phát hiện quan trọng:

- **FINDING-01 [P0 / BLOCKER]:** Đứt gãy chức năng dịch hoàn chỉnh: Thiếu trường dữ liệu trong AI Schema và thiếu API dịch toàn văn (`MOD-AI-001` không có data hiển thị).
- **FINDING-02 [P0 / BLOCKER]:** Mâu thuẫn mã màn hình AI: `KRL-AI-001` viện dẫn `SCR-AI-001` đến `SCR-AI-004`, trong khi toàn hệ thống chỉ có `SCR-DOC-001`, `SCR-DOC-002`, `SCR-AI-001`.
- **FINDING-03 [P0 / BLOCKER]:** Thiếu hoàn toàn đặc tả hạ tầng Push Notification (kênh truyền FCM/APNs, thời điểm gửi trong ngày, xử lý quá hạn).
- **FINDING-04 [P0 / BLOCKER]:** Thiếu đặc tả thuật toán và thư viện kiểm tra chất lượng ảnh trước khi gửi AI (độ mờ, tối, nghiêng, lóa bị bỏ ngỏ).
- **FINDING-05 [P1 / MAJOR]:** Bảng Master danh mục giấy tờ (`categories`) bỏ quên các loại giấy tờ sinh hoạt cốt lõi từ 企画書 (`school`, `housing`, `utility`).
- **FINDING-06 [P1 / MAJOR]:** Lệch mã ngôn ngữ tiếng Nhật giữa API Validator (`ja_simple`) và AI Prompt Contract / Test Spec (`ja`).
- **FINDING-07 [P1 / MAJOR]:** Thiếu hoàn toàn tài liệu thiết kế hạ tầng (`KRL-INF-001`) và template CloudFormation cho AWS EC2.
- **FINDING-08 [P1 / MAJOR]:** Thiếu tài liệu biểu đồ trình tự (`KRL-SQ-001` Sequence Diagram) theo đúng template của trường.
- **FINDING-09 [P1 / MAJOR]:** Bản thiết kế chức năng tiếng Nhật (`KRL-FL-001`) thiếu toàn bộ tiêu chí nghiệm thu kiểm chứng được (`AC-xxx`).
- **FINDING-10 [P2 / MINOR]:** Thiếu đặc tả chuyển đổi niên hiệu Nhật Bản (Wareki: Reiwa) sang Dương lịch (Seireki).
- **FINDING-11 [P2 / MINOR]:** Chưa quy định thời gian sống (TTL) và API lấy URL xem ảnh hóa đơn trên Dashboard.
- **FINDING-12 [P2 / MINOR]:** Điểm điều hướng sau khi xử lý toàn bộ Candidate bị đánh dấu là `TBD`.
- **FINDING-13 [P2 / MINOR]:** Thiếu cơ chế xóa và chỉnh sửa độc lập Payment record.
- **FINDING-14 [P3 / IMPROVEMENT]:** WBS dự án chỉ lưu link Notion, chưa đóng băng thành tài liệu trong repo.

---

## D. REQUIREMENT TRACEABILITY MATRIX (MA TRẬN TRUY VẾT YÊU CẦU MVP)

Ma trận đối chiếu xuyên suốt: `Requirement (FR) -> User Flow -> Screen -> API -> Database -> Test Case`:

| FR ID | Tên chức năng | Nguồn 企画書 | User Flow | Screen / Modal ID | API ID | Database Tables | Test Case ID | Trạng thái Traceability |
|---|---|---|---|---|---|---|---|:---:|
| **FR-AUTH-001** | Đăng ký tài khoản | Mục 10, Baseline | `FLOW-AUTH-001` | `SCR-AUTH-001` | `API-AUTH-001` | `users`, `user_profiles` | `TC-AUTH-001`, `TC-AUTH-002` | **ĐẠT (Full)** |
| **FR-AUTH-002** | Đăng nhập | Mục 10, Baseline | `FLOW-AUTH-001` | `SCR-AUTH-002` | `API-AUTH-002`, `API-AUTH-003`, `API-AUTH-004` | `users`, `personal_access_tokens` | `TC-AUTH-003`, `TC-AUTH-004` | **ĐẠT (Full)** |
| **FR-AUTH-003** | Xóa tài khoản | Mục 9, Baseline | `FLOW-ACCOUNT-001` | `SCR-PROFILE-001`, `MOD-AUTH-001` | `API-ACCOUNT-001` | `account_deletion_jobs`, cascade all | `TC-AUTH-005`, `TC-SEC-004` | **ĐẠT (Full)** |
| **FR-DOC-001** | Chụp giấy tờ đa trang | Mục 6.1 | `FLOW-DOC-001` | `SCR-DOC-001`, `SCR-DOC-002` | `API-DOC-001` | `analysis_sessions`, `analysis_pages` | `TC-DOC-001` ~ `003` | **ĐẠT (Full)** |
| **FR-DOC-002** | Kiểm tra chất lượng ảnh | Mục 6.1 | `FLOW-DOC-001` | `SCR-DOC-002` | Client check / `API-DOC-001` | `analysis_pages.quality_status` | `TC-DOC-004`, `TC-DOC-005` | **CHƯA ĐẠT (Thiếu thuật toán)** |
| **FR-AI-001** | AI phân tích nội dung | Mục 6.2 | `FLOW-AI-001` | `SCR-AI-001` | `API-DOC-001`, `API-DOC-002`, `API-DOC-003` | `analysis_sessions`, `ai_usage_*` | `TC-AI-002`, `006`, `007` | **ĐẠT (Full)** |
| **FR-AI-002** | Phân loại giấy tờ | Mục 6.3 | `FLOW-AI-001` | `SCR-AI-001` | `API-DOC-002` | `categories`, `analysis_candidates` | `TC-AI-002` | **CHƯA ĐẠT (Thiếu category)** |
| **FR-AI-003** | Đánh giá mức quan trọng | Mục 6.4 | `FLOW-AI-001` | `SCR-AI-001`, `MOD-TODO-001` | `API-DOC-002` | `importance_levels`, `analysis_candidates` | `TC-AI-002` | **ĐẠT (Full)** |
| **FR-AI-004** | Giải thích & Dịch văn bản | Mục 6.2 | `FLOW-AI-001` | `SCR-DOC-002`, `SCR-AI-001`, `MOD-AI-001` | `API-DOC-001`, `API-DOC-002` | `analysis_sessions` | `TC-AI-001` | **BỊ CHẶN (Thiếu API Full Translation)** |
| **FR-AI-005** | Trích xuất ToDo/Hạn/Tiền | Mục 6.5 | `FLOW-AI-001` | `SCR-AI-001`, `MOD-TODO-001` | `API-DOC-002` | `analysis_candidates` | `TC-AI-003`, `TC-AI-010` | **ĐẠT (Full)** |
| **FR-TODO-001** | Kiểm tra, sửa & lưu ToDo | Mục 6.5 | `FLOW-TODO-001` | `SCR-AI-001`, `MOD-TODO-001` | `API-TODO-001` | `todos`, `analysis_candidates` | `TC-TODO-001` ~ `003` | **ĐẠT (Full)** |
| **FR-TODO-002** | Quản lý tiến trình ToDo | Mục 6.6 | `FLOW-TODO-002` | `SCR-HOME-001`, `SCR-TODO-001`, `MOD-TODO-001` | `API-TODO-002` ~ `006` | `todos`, `todo_events` | `TC-TODO-007`, `TC-TODO-008` | **ĐẠT (Full)** |
| **FR-NOT-001** | Nhắc hạn 3 ngày & 1 ngày | Mục 6.7 | `FLOW-ACCOUNT-001` | `SCR-HOME-001`, `SCR-PROFILE-001` | `API-NOTIF-001`, `API-NOTIF-002` | `notification_settings`, `notification_rules`, `notification_deliveries` | `TC-NOT-001` ~ `003` | **CHƯA ĐẠT (Thiếu push transport)** |
| **FR-DASH-001** | Dashboard tổng quan | Mục 6.9 | Main Flow | `SCR-HOME-001` | `API-HOME-001`, `API-HOME-002` | `todos`, `payment_records` | `TC-NFR-004` | **ĐẠT (Full)** |
| **FR-PAY-001** | Lưu ảnh hóa đơn tùy chọn | Mục 6.8 | `FLOW-TODO-001` | `MOD-TODO-001`, `SCR-HOME-001` | `API-IMG-001` | `invoice_images` | `TC-PAY-003`, `TC-PAY-004` | **ĐẠT (Full)** |
| **FR-PAY-002** | Lịch sử thanh toán tháng | Mục 6.10 | `FLOW-TODO-002` | `SCR-HOME-001` | `API-HOME-002` | `payment_records` | `TC-PAY-001`, `TC-PAY-002` | **ĐẠT (Full)** |

---

## E. CROSS-DOCUMENT CONFLICTS (DANH SÁCH MÂU THUẪN GIỮA CÁC TÀI LIỆU)

1. **Mâu thuẫn mã màn hình:**
   - *Bên A:* `sekkeisho/KRL-AI-001-ai-contract.md` (dòng 276-282) định nghĩa `SCR-AI-001`, `SCR-AI-002`, `SCR-AI-003`, `SCR-AI-004`.
   - *Bên B:* `sekkeisho/KRL-SF-001-screen-list-v0.2.md` (dòng 107-119) và `sekkeisho/KRL-UL-001-screen-layout.md` chỉ có `SCR-DOC-001`, `SCR-DOC-002`, `SCR-AI-001`. Không tồn tại `SCR-AI-002` đến `004`.
2. **Mâu thuẫn mã ngôn ngữ tiếng Nhật:**
   - *Bên A:* `sekkeisho/KRL-API-001-api-design.md` (dòng 208) quy định tham số `explanation_language` là `ja_simple`.
   - *Bên B:* `sekkeisho/KRL-AI-001-ai-contract.md` (dòng 111) và `sekkeisho/KRL-TS-001-test-specification.md` (dòng 124) quy định mã là `ja`.
3. **Mâu thuẫn danh mục giấy tờ thực tế:**
   - *Bên A:* `kikakusho/KuraLife.docx` (mục 6.3, 6.10) xác định phạm vi phục vụ cả tiền nhà (`住居・家賃`), tiền điện/gas/nước (`公共料金`), giấy tờ trường học (`学校`).
   - *Bên B:* `sekkeisho/KRL-TD-001-table-definition.md` (dòng 85) và `sekkeisho/KRL-AI-001-ai-contract.md` (dòng 152) chỉ định nghĩa và seed 4 giá trị: `administrative`, `insurance`, `tax`, `unknown`.
4. **Mâu thuẫn mức độ chi tiết Function List:**
   - *Bên A:* `sekkeisho/KRL-FL-001-function-list.md` (bản nộp tiếng Nhật) bị lược bỏ hoàn toàn Acceptance Criteria (chỉ có bảng 16 dòng).
   - *Bên B:* `drafts/KRL-FL-001_function-list.md` (bản nháp tiếng Việt) có đầy đủ Acceptance Criteria cho từng chức năng.

---

## F. IMPLEMENTATION SIMULATION RESULTS (MÔ PHỎNG 12 LUỒNG TRIỂN KHAI)

Giả định đội ngũ 6 lập trình viên triển khai dự án chỉ dựa vào tài liệu thiết kế:

| Luồng nghiệp vụ | Phân loại khả năng triển khai | Thông tin còn thiếu / Lỗ hổng kỹ thuật | Rủi ro xảy ra khi code | Biện pháp bắt buộc phải sửa |
|---|:---:|---|---|---|
| **1. Đăng ký & Đăng nhập** | `IMPLEMENTABLE_WITH_ASSUMPTIONS` | Payload `API-AUTH-001` không có trường `display_name` trong khi bảng `user_profiles` yêu cầu. | Profile bị rỗng hoặc lỗi thiếu trường khi insert DB. | Bổ sung `display_name` vào Request Body đăng ký. |
| **2. Chụp ảnh nhiều trang** | `IMPLEMENTABLE` | Không có (Đặc tả 1-10 trang, giới hạn 5MB/trang, thứ tự trang rất rõ ràng). | Rủi ro tràn RAM nếu lưu base64 trong state (cần dùng file path). | Dùng URI file cục bộ trong state React Native. |
| **3. Kiểm tra ảnh & Xử lý lỗi** | **`BLOCKED`** | Thiếu thuật toán, thư viện và ngưỡng số học để kiểm tra độ mờ, tối, nghiêng, lóa. | Lập trình viên không thể code; tính năng cốt lõi bị tê liệt. | Thực hiện spike kỹ thuật xác định thư viện và ngưỡng tính. |
| **4. Gọi AI & Phân tích kết quả** | `IMPLEMENTABLE_WITH_ASSUMPTIONS` | Lệch mã ngôn ngữ `ja` vs `ja_simple`; thiếu Wareki conversion; thiếu category tiền nhà/điện. | API chặn request với lỗi 422; AI phân loại sai giấy tờ. | Đồng bộ enum ngôn ngữ và mở rộng category seed. |
| **5. Hiển thị giải thích & Dịch** | **`BLOCKED`** | Schema AI và API không có trường và endpoint cho bản dịch toàn văn `MOD-AI-001`. | Mở Modal bản dịch toàn văn bị trắng tinh, không có data. | Bổ sung trường `full_translation` vào AI Schema và API. |
| **6. Chọn, sửa & lưu ToDo** | `IMPLEMENTABLE` | Không có (Đặc tả candidate selection, Modal bottom sheet, `POST /todos` idempotency rất tốt). | Không có rủi ro lớn. | Triển khai theo đúng đặc tả v0.2. |
| **7. Quản lý hạn & Notification** | **`BLOCKED`** | Thiếu Push transport (FCM/APNs), thiếu giờ bắn tin trong ngày, thiếu xử lý quá hạn. | Không thể cấu hình background push; thông báo không hoạt động. | Chốt FCM, cấu hình gửi `09:00 JST`, chốt policy Overdue. |
| **8. Đánh dấu hoàn thành** | `IMPLEMENTABLE` | Không có (Đặc tả `POST /todos/{id}/complete`, hủy scheduled notification rất rõ ràng). | Không có rủi ro lớn. | Triển khai theo đúng đặc tả v0.2. |
| **9. Lưu ảnh hóa đơn tùy chọn** | `IMPLEMENTABLE_WITH_ASSUMPTIONS` | Chưa định nghĩa TTL cho signed URL và endpoint lấy URL xem ảnh trên Dashboard. | Link xem ảnh bị hết hạn nếu người dùng mở Dashboard lâu. | Quy định TTL 15 phút và thêm endpoint lấy URL xem ảnh. |
| **10. Lịch sử thanh toán tháng** | `IMPLEMENTABLE` | Không có (Phân biệt rạch ròi 4 trường ngày tháng và 3 trạng thái thanh toán). | Không có rủi ro lớn. | Triển khai theo đúng đặc tả v0.2. |
| **11. Xóa ToDo** | `IMPLEMENTABLE` | Không có (Soft-delete ToDo, set null liên kết payment, xóa ảnh hóa đơn liên quan). | Cần đảm bảo transaction DB khi xóa ảnh trên storage. | Đưa logic dọn dẹp Storage vào Job xử lý. |
| **12. Xóa tài khoản cascade** | `IMPLEMENTABLE` | Không có (Modal confirm, tạo job xóa bất đồng bộ, revoke token, cascade sạch dữ liệu). | Backup retention cần giám sát việc tự động hủy sau 7 ngày. | Viết script cron xóa backup sau 7 ngày. |

---

## G. SECURITY & DATA LIFECYCLE FINDINGS (ĐÁNH GIÁ BẢO MẬT VÀ QUYỀN RIÊNG TƯ)

### 1. Điểm mạnh vượt trội (Đạt chuẩn cao)
- **Kiến trúc Zero Data Leakage mặc định:** Tuân thủ nghiêm ngặt nguyên tắc chỉ lưu những gì người dùng chủ động chọn (`CONFIRMED`). Toàn bộ ảnh chụp thô, prompt thô, JSON thô của Gemini đều là dữ liệu tạm thời (Transient), lưu tối đa 5 phút trong `analysis_sessions` và tự động dọn sạch khi cancel, logout, timeout hoặc app ở background quá 5 phút.
- **Ranh giới bảo vệ người dùng (Multi-tenancy Isolation):** Ứng dụng di động React Native hoàn toàn không giữ Database Credential, Supabase Service Key hay Gemini API Key. Toàn bộ đi qua Laravel Backend API và luôn được kiểm tra quyền sở hữu (`user_id`) thông qua Sanctum Token.
- **Chính sách môi trường & Free Tier an toàn:** Tài liệu `KRL-ADR-001` và `KRL-AI-001` quy định rõ ràng: Giai đoạn phát triển chỉ dùng Mock hoặc giấy tờ ẩn danh (Anonymized document), tuyệt đối không gửi giấy tờ có thông tin thật lên Gemini Free Tier để tránh vi phạm chính sách dữ liệu của Google.
- **Chống tấn công Prompt Injection từ giấy tờ:** System Prompt đã có điều khoản cô lập nội dung giấy tờ là "Untrusted content", ngăn chặn việc kẻ xấu in các chỉ dẫn phá hoại hoặc hack prompt vào trong văn bản.

### 2. Điểm cần củng cố trước khi code
- **Cơ chế Purge khi ứng dụng bị tắt ngang (App Killed):** Quy định "xóa dữ liệu tạm sau 5 phút ở background" không thể phụ thuộc vào code React Native vì hệ điều hành mobile có thể giải phóng tiến trình bất cứ lúc nào. Bắt buộc phải có một Scheduled Command phía Laravel Backend (`php artisan kuralife:purge-transient`) chạy định kỳ mỗi 5 phút quét các session có `expires_at < NOW()` để dọn sạch database và storage.

---

## H. TECHNOLOGY & DEPLOYMENT FEASIBILITY (TÍNH KHẢ THI CÔNG NGHỆ VÀ DEPLOY)

| Công nghệ | Lựa chọn đã chốt | Khả thi lý thuyết | Đánh giá khả thi thực tế hiện tại | Rủi ro / Điểm nghẽn cần tháo gỡ |
|---|---|:---:|:---:|---|
| **Frontend Mobile** | React Native | Có | **Khả thi một phần** | Cần chọn thư viện Image Quality Check và Push Notification trước khi dựng dự án. |
| **Backend API** | Laravel 11.x | Có | **Khả thi cao** | Kiến trúc Clean Architecture / Adapter Interface (`AiDocumentAnalyzer`) rất chuẩn mực. |
| **Database** | PostgreSQL (Supabase) | Có | **Khả thi cao** | Thiết kế 18 bảng vật lý với UUID, CHECK constraint, Composite PK Quota rất chặt chẽ. |
| **Object Storage** | Supabase Storage (Private) | Có | **Khả thi cao** | Lưu private bucket và phát hành signed URL ngắn hạn là giải pháp an toàn tối ưu. |
| **AI Provider** | Gemini API (`gemini-3.8-flash`) | Có | **Cần xác minh runtime** | Cần kiểm tra mã model thực tế khả dụng trên Google AI Studio tại thời điểm dev; cần fix schema dịch. |
| **Hạ tầng Cloud** | AWS EC2 qua CloudFormation | Có | **CHƯA KHẢ THI (Thiếu thiết kế)** | Hoàn toàn chưa có CloudFormation template, chưa định nghĩa thông số mạng, OS, PHP, SSL. |

---

## I. PRIORITIZED REMEDIATION PLAN (KẾ HOẠCH KHẮC PHỤC THEO THỨ TỰ ƯU TIÊN)

Để đạt mục tiêu chất lượng **≥ 95/100** và chuyển trạng thái sang **`READY_TO_IMPLEMENT`**, nhóm cần thực hiện các công việc sửa chữa thiết kế theo thứ tự sau:

```mermaid
flowchart TD
    Step1["1. Sửa lỗi P0: Bổ sung Full Translation vào AI Schema & API"] --> Step2["2. Sửa lỗi P0: Đồng bộ Screen ID trong KRL-AI-001"]
    Step2 --> Step3["3. Sửa lỗi P0: Chốt Push Transport (FCM), giờ bắn tin, Overdue"]
    Step3 --> Step4["4. Spike kỹ thuật P0: Thuật toán & thư viện Image Quality Check"]
    Step4 --> Step5["5. Sửa lỗi P1: Bổ sung Category tiền nhà, điện nước, trường học"]
    Step5 --> Step6["6. Sửa lỗi P1: Đồng bộ mã ngôn ngữ ja_simple xuyên suốt"]
    Step6 --> Step7["7. Sửa lỗi P1: Viết tài liệu KRL-INF-001 & CloudFormation Template"]
    Step7 --> Step8["8. Sửa lỗi P1: Bổ sung Sequence Diagram KRL-SQ-001"]
    Step8 --> Step9["9. Sửa lỗi P1: Bổ sung Acceptance Criteria tiếng Nhật vào KRL-FL-001"]
    Step9 --> Step10["10. Sửa lỗi P2: Bổ sung rule Wareki, signed URL TTL, chốt Flow exit"]
```

---

## J. FINAL READINESS CHECKLIST (CHECKLIST ĐIỀU KIỆN TIÊN QUYẾT TRƯỚC KHI CODE)

Trước khi toàn đội 6 người bắt đầu viết những dòng code đầu tiên, Technical Lead và Project Manager phải tích đủ toàn bộ các ô dưới đây:

- [ ] **Khắc phục hoàn toàn 4 lỗi P0:**
  - [ ] Schema AI và `API-DOC-002` đã có trường `full_translation`.
  - [ ] Screen ID trong `KRL-AI-001` đã đồng bộ với `SCR-DOC-001`, `SCR-DOC-002`, `SCR-AI-001`.
  - [ ] Đã chốt hạ tầng Push Notification (FCM), scheduler time `09:00 JST` và policy quá hạn.
  - [ ] Đã hoàn thành spike kỹ thuật Image Quality Check, xác định được thư viện và ngưỡng số học.
- [ ] **Khắc phục hoàn toàn 5 lỗi P1:**
  - [ ] Đã thêm `school`, `housing`, `utility` vào seed data `categories` và prompt contract.
  - [ ] Đã thống nhất mã ngôn ngữ `ja_simple` trên toàn bộ tài liệu.
  - [ ] Đã tạo file template CloudFormation `kuralife-ec2.yml` và tài liệu `KRL-INF-001`.
  - [ ] Đã bổ sung tài liệu biểu đồ tuần tự `KRL-SQ-001` theo mẫu trường.
  - [ ] Đã dịch toàn bộ `AC-xxx` vào `sekkeisho/KRL-FL-001-function-list.md`.
- [ ] **Đảm bảo tính nhất quán dữ liệu:**
  - [ ] Quy định rõ TTL cho signed URL của ảnh hóa đơn (15 phút).
  - [ ] Bổ sung rule chuyển đổi niên hiệu Nhật Bản (Wareki) vào prompt engine.
  - [ ] Xác nhận điểm điều hướng dứt khoát sau khi xử lý xong Candidate.
- [ ] **Đánh giá lại chất lượng (Target):**
  - [ ] Từng tiêu chí cốt lõi đạt tối thiểu **95/100**.
  - [ ] Không còn bất kỳ luồng MVP nào bị đánh giá là **`BLOCKED`**.
