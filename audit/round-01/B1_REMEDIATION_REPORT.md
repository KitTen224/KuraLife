# KuraLife — Báo cáo chỉnh sửa thiết kế Batch B1

- **Ngày báo cáo:** 2026-10-30
- **Phạm vi:** AI/API contract của luồng document → result → ToDo; các tài liệu phụ thuộc trực tiếp.
- **Căn cứ:** [kế hoạch batch](REMEDIATION_BATCH_PLAN.md), [findings](FINDINGS.md), commit hiện tại `2d353cd` (`batch1`). Báo cáo này ghi nhận công việc đã làm; commit đã có trước khi tạo báo cáo này.
- **Giới hạn:** Chỉ kiểm tra tài liệu tĩnh. Chưa chạy ứng dụng, thử nghiệm Gemini trên bộ tài liệu thật, tạo lại PDF, migration hoặc deploy.

## 1. Kết quả theo finding

| Finding | Trạng thái | Kết quả và giới hạn |
|---|---|---|
| F01 | `PARTIALLY_FIXED` | Đã định nghĩa dịch toàn văn theo yêu cầu khi mở `MOD-AI-001`: `API-DOC-005` trả `original_text` và `full_translation`, giữ thứ tự trang, lỗi, quota và transient retention. Chưa đo tính khả thi với tài liệu dài, chất lượng dịch và thời hạn session 5 phút. AC nguyên văn của audit yêu cầu `API-DOC-002.full_translation` không được áp dụng vì thiết kế đã chọn endpoint riêng; cần xác minh hành vi tương đương bằng thử nghiệm. |
| F02 | `FIXED` ở nguồn Markdown | Bảng truy vết trong AI contract đã bỏ Screen ID cũ `SCR-AI-002/003/004`, nối về Screen/Modal hiện hành. Draft lịch sử không bị thay đổi. |
| F06 | `FIXED` ở nguồn Markdown | `explanation_language` dùng `ja_simple` cho tiếng Nhật dễ hiểu; nguyên văn dùng `document_language: ja`. Prompt phân tích tăng lên `kuralife-doc-v2`, đồng bộ API, schema, test. |
| NEW-02 | `FIXED` ở nguồn Markdown | Analysis Session thống nhất `queued → analyzing → result`, `error → queued` khi retry; `completed` chỉ là trạng thái ToDo. |
| NEW-03 | `FIXED` ở nguồn Markdown | Provider `due_date` được validate rồi map sang `due_at` dạng ngày/`null` ở API, data và ToDo; không tự gắn giờ/timezone. Chuyển 和暦 chi tiết vẫn thuộc F10/B3. |

**Chưa xử lý trong B1:** F03–F05, F07–F14, NEW-01 và NEW-04. F04 là B2; F05/F10 thuộc B3. Không coi các finding này đã được giải quyết bởi sửa B1.

## 2. File và thay đổi thực tế

| File | Vị trí | Trước → Sau | Lý do |
|---|---|---|---|
| [design baseline](../../2026-10-28_kuralife-design-baseline.md) | Mục quyết định B1, cuối file | Ngôn ngữ/state/date còn không thống nhất → ghi quyết định thiết kế B1 cho `ja_simple`, session status, date mapping. | Giữ một nguồn quyết định để các contract phụ thuộc tham chiếu. |
| [KRL-AI-001](../../sekkeisho/KRL-AI-001-ai-contract.md) | §2–§6 và traceability | Chưa có contract dịch toàn văn có thể kiểm tra; ID Screen cũ; language/status/date lệch → schema dịch `kuralife-translation-v1`, luồng on demand, state và mapping, Screen ID hiện hành. | Sửa nguồn AI contract trước. |
| [KRL-API-001](../../sekkeisho/KRL-API-001-api-design.md) | `API-DOC-001/002/005` | Kết quả không đủ cho modal; status/date/language chưa đồng bộ → endpoint dịch khi mở modal, response/exception, state polling và `due_at`. | Client/Backend cần contract cùng nghĩa. |
| [KRL-DATA-001](../../sekkeisho/KRL-DATA-001-data-design.md) và [KRL-TD-001](../../sekkeisho/KRL-TD-001-table-definition.md) | Analysis Session/Page/Candidate | Chưa có tham chiếu transient translation và state/date đồng nhất → ref object mã hóa, status và `due_at date nullable`. | Giữ vòng đời dữ liệu và schema logic nhất quán. |
| [KRL-SF-002](../../sekkeisho/KRL-SF-002-screen-flow.md) và [KRL-UL-001](../../sekkeisho/KRL-UL-001-screen-layout.md) | Luồng AI và `MOD-AI-001` | Modal chưa có nguồn full text rõ ràng → trạng thái loading/error/reopen và dữ liệu từ `API-DOC-005`. | Người dùng có đường đi cụ thể tới bản dịch. |
| [KRL-TS-001](../../sekkeisho/KRL-TS-001-test-specification.md) | `TC-AI-001/002`, `TC-AI-013–015` | Chưa kiểm chứng dịch đầy đủ, state/date mapping → cập nhật test hiện có và thêm test contract. | Giữ trace `FR → Screen → API → Data → Test`. |
| [KRL-ADR-001](../../sekkeisho/KRL-ADR-001-gemini-development-policy.md) | Prompt version | `kuralife-doc-v1` → `kuralife-doc-v2`. | Version hóa instruction `ja_simple`; đây là tài liệu phụ thuộc trực tiếp. |

Các Markdown nguồn trên là 9 file B1 đã sửa. Bản sao trước khi sửa được lưu tại [`_work/backups/20261030-124741-b1-design/`](../../_work/backups/20261030-124741-b1-design/). PDF hiện có trong `sekkeisho/pdf/` chưa được xuất lại.

## 3. Kiểm tra và regression

- Lần kiểm tra tĩnh sau sửa B1: `git diff --check` đạt; version frontmatter/metadata của 8 file 設計書 khớp; code fence, độ rộng bảng và 5 liên kết tương đối được kiểm; các ID truy vết liên quan được đối chiếu.
- Lần đối chiếu hiện tại: working tree sạch trước khi tạo báo cáo; `2d353cd` chứa các thay đổi B1 và các nguồn Markdown vẫn có `API-DOC-005`, `ja_simple`, `queued`, `due_at`, `TC-AI-013–015`.
- Test ứng dụng, Gemini, dịch tài liệu dài, timeout, quota, retention thực tế và PDF rendering: `NOT_RUN`. Vì thế F01 chưa đạt điều kiện đóng hoàn toàn.
- B1 không sửa 企画書, code ứng dụng, migration, tài nguyên AWS/Supabase hoặc template gốc.

## 4. Rủi ro và việc kế tiếp

- Dịch đầy đủ có thể vượt thời gian session 5 phút hoặc thiếu trang dù JSON hợp lệ; cần bộ tài liệu có nhãn để đo chất lượng, độ dài, latency và quota trước khi đóng F01.
- `ja_simple` và date mapping đã đồng bộ ở mức thiết kế; chưa có bằng chứng runtime. F10 về 和暦 chưa chốt trong B1.
- **Batch kế tiếp B2:** F04/FX-04, bắt đầu bằng E1 image quality spike. Cần ảnh giấy tờ có nhãn và thiết bị mục tiêu để đo false positive/negative, thời gian và RAM. Không đưa ngưỡng Laplacian/luminance trong báo cáo audit thành `CONFIRMED` khi chưa có số đo. Chỉ sau E1 mới cập nhật các 設計書 phụ thuộc theo trace `FR-DOC-002 → SCR-DOC-002 → API-DOC-001 → analysis_pages.quality_status → TC-DOC-004/005/006`.
