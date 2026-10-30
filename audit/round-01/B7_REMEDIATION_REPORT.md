# KuraLife — Báo cáo chỉnh sửa thiết kế Batch B7

- **Ngày:** 2026-10-30.
- **Phạm vi:** F08 (sequence diagram), F14/D10 (WBS offline). Không xử lý finding khác.
- **Trạng thái ban đầu:** `main...origin/main [ahead 5]`, working tree sạch trước các thử nghiệm B7. `debug.log` do Chromium tạo thêm ba dòng đã được đưa về nội dung ban đầu; không sửa log của thành viên khác.
- **Backup trước sửa:** [`_work/backups/20261030-b7-sequence/`](../../_work/backups/20261030-b7-sequence/) chứa baseline trước khi ghi D10. Tài liệu SQ là file mới.

## 1. Kết quả từng finding

| Finding | Mức độ thực tế | Verification / trạng thái sửa | Bằng chứng và quyết định | Điều kiện còn thiếu |
|---|---|---|---|---|
| F08 | P2 cho traceability; không có bằng chứng tài liệu SQ là hồ sơ nộp bắt buộc | `PARTIALLY_VALID` → `PARTIALLY_FIXED` | Trước B7, `sekkeisho/` chưa có sequence diagram. Đã tạo [`KRL-SQ-001`](../../sekkeisho/KRL-SQ-001-sequence-diagram.md) v0.1 Draft: 5 flow AI async/save, retry/translation, server purge, invoice image partial failure, account deletion. Đối chiếu mẫu trường `シーケンス図テンプレート(サンプル).xlsx`: có participant/lifeline, message và nhánh điều kiện; giữ template gốc. | Chưa render được Mermaid, chưa có xác nhận của trường về format nộp, chưa chạy API/Job/Storage. Không đánh dấu `FIXED`. |
| F14 | P3 | `FALSE_POSITIVE` đối với yêu cầu sửa hiện tại; không tạo file | Bằng chứng audit đúng ở mức workspace chỉ có [`ASIA_UNITY_WBS.txt`](../../ASIA_UNITY_WBS.txt) trỏ tới Notion, nhưng không chứng minh WBS offline là yêu cầu nộp. D10 được người dùng chốt: chưa cần snapshot offline, giữ link. Đã ghi quyết định vào [baseline](../../2026-10-28_kuralife-design-baseline.md). | Nếu trường yêu cầu WBS offline sau này, kiểm nội dung nguồn và yêu cầu nộp trước khi tạo `KRL-WBS-001`. |

## 2. Root cause và dependency

| Root cause | Trước → sau | Chuỗi phụ thuộc |
|---|---|---|
| Thiếu góc nhìn tuần tự cho các thao tác async và cleanup. | Chỉ có flow/screen/data/API độc lập → tài liệu SQ nêu thứ tự Mobile → API → Worker/Job → Gemini/DB/Storage, nhánh thành công/lỗi và điểm commit. Không thêm chức năng MVP. | `FR-DOC/AI/TODO/PAY/AUTH` → `SCR-DOC/AI/HOME/PROFILE` và Modal → `API-DOC/TODO/IMG/ACCOUNT` + Jobs → `analysis_*`, `todos`, `payment_records`, `invoice_images`, `account_deletion_jobs` → `TC-DOC/AI/TODO/PAY/AUTH/SEC`. |
| Audit suy diễn nghĩa vụ WBS offline từ việc chỉ có một link. | Link Notion tiếp tục là nguồn WBS hiện tại; D10 nêu rõ chưa cần bản đóng băng trong repo. | Không có thay đổi phụ thuộc đối với WBS/template; nếu có yêu cầu trường mới thì mở lại quyết định. |

Các flow SQ dựa trên contract hiện hành của [`KRL-API-001`](../../sekkeisho/KRL-API-001-api-design.md), [`KRL-DATA-001`](../../sekkeisho/KRL-DATA-001-data-design.md), [`KRL-TD-001`](../../sekkeisho/KRL-TD-001-table-definition.md), [`KRL-SF-002`](../../sekkeisho/KRL-SF-002-screen-flow.md) và [`KRL-TS-001`](../../sekkeisho/KRL-TS-001-test-specification.md). Chúng được đọc để đối chiếu, không sửa trong B7. B2/F04 quality threshold và B6/F07 deployment/backup vẫn là dependency chưa hoàn tất; SQ ghi `TBD` tại đúng ranh giới.

## 3. Change log

| File | Vị trí | Trước → sau; lý do |
|---|---|---|
| [`KRL-SQ-001`](../../sekkeisho/KRL-SQ-001-sequence-diagram.md) v0.1 Draft (mới) | §1–9 | Không có tài liệu sequence → 5 sơ đồ Mermaid, diễn giải privacy/commit, bảng traceability và checklist. Dùng metadata theo trường; không chỉnh mẫu Excel. |
| [Baseline](../../2026-10-28_kuralife-design-baseline.md) | Cuối file, mục B7 | D10 chưa ghi → ghi quyết định người dùng: giữ WBS link, chưa tạo offline snapshot. Backup trước sửa được lưu. |
| Báo cáo này | Toàn file | Ghi trạng thái và bằng chứng B7; không coi kiểm tra tĩnh là bằng chứng render. |

## 4. Verification và regression

- **PASS tĩnh:** 5 code fence `sequenceDiagram`, số `box/alt/opt/loop` và `end` cân bằng; 9 heading đánh số; frontmatter có mặt; 32 ID đầy đủ `FR/SCR/MOD/API/JOB/TBL/TC` đều xuất hiện trong các 設計書 hiện hành.
- **PASS đối chiếu:** AI `202 queued`/polling/result, Retry một lần, translation theo yêu cầu, Session 5 phút và server purge, ToDo Commit độc lập với image upload, URL ảnh TTL 5 phút, account deletion job đều khớp nguồn. Giữ `TBD` cho quality threshold và chi tiết backup/restore.
- **`NOT RUN` render:** `mmdc` không khởi động được Chromium trên máy này. Trình duyệt tích hợp từ chối URL `file:` theo URL policy; không thử lách qua một browser surface khác. Vì vậy chưa chứng minh được Mermaid compile/render thành công.
- **`NOT RUN` runtime:** App, API, Queue/Scheduler, Gemini, Supabase Storage, account deletion và E1 không chạy trong batch tài liệu.
- **Regression còn cần xác minh:** Save/Purge race không xóa ToDo đã lưu; mất kết nối sau Image upload không Rollback ToDo; Storage lỗi không làm mất Object Key trước retry; account deletion không tuyên bố hoàn tất khi object còn tồn tại. Các trường hợp này đã có Test ID trong SQ nhưng execution vẫn `NOT RUN`.
- **PASS Markdown/Git:** link tương đối của báo cáo đều tồn tại; các bảng và code fence trong hai file Markdown mới cân bằng; `git diff --check` trên thay đổi tracked không có lỗi whitespace. `git status` cuối batch chỉ gồm baseline, tài liệu SQ mới, báo cáo này và bản backup baseline. Không chỉnh 企画書/PDF/template trường, không commit/push/deploy.

## 5. Gate và bước tiếp theo

- **F08:** giữ `PARTIALLY_FIXED` đến khi render cả 5 Mermaid block bằng môi trường được phép, sửa lỗi cú pháp nếu có, đối chiếu ảnh với template trường và xác nhận yêu cầu nộp/format. Nếu format bắt buộc là Excel, chuyển nội dung đã duyệt vào một bản điền từ template; không sửa file mẫu gốc.
- **F14:** đóng đề nghị tạo offline WBS theo D10 hiện hành. Chỉ mở lại khi nhóm/trường đưa ra yêu cầu mới.
- **Ngoài B7:** B2/F04 bị chặn bởi E1 chưa có ảnh gắn nhãn và thiết bị mục tiêu. B6/F07 và NEW-04 còn cần tham số triển khai, backup/restore và bằng chứng chạy Purge. Không dùng SQ để thay thế các gate này.
- **Round 2:** chưa yêu cầu audit lại hoặc xuất PDF khi F08 render và các dependency quan trọng còn mở.
