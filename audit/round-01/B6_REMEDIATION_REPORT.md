# KuraLife — Báo cáo chỉnh sửa thiết kế Batch B6

- **Ngày:** 2026-10-30.
- **Phạm vi:** F07 và NEW-04; chỉ sửa thiết kế Markdown và baseline phụ thuộc trực tiếp.
- **Trạng thái Git trước sửa:** `main...origin/main [ahead 4]`, working tree sạch.
- **Backup trước sửa:** [`_work/backups/20261030-b6-purge/`](../../_work/backups/20261030-b6-purge/) chứa bản gốc của 8 file đã sửa.
- **Quyết định nhóm trong chat:** một EC2 cho Laravel API, queue worker và scheduler; Supabase PostgreSQL + private Storage; TLS tại reverse proxy trên EC2; secret lấy từ SSM Parameter Store hoặc Secrets Manager. Dự kiến chọn một AWS Region tại Hoa Kỳ, mã Region chưa rõ; domain ngắn hạn sẽ tìm sau. Không có thông tin VPC/Subnet, ngân sách, Supabase plan/backup.

## 1. Kết quả từng finding

| Finding | Mức độ | Trạng thái | Bằng chứng đã sửa | Điều kiện còn thiếu |
|---|---|---|---|---|
| F07 | P1 deployment | `PARTIALLY_FIXED` | Tạo `KRL-INF-001` v0.1 với topology một EC2, boundary AWS/Supabase, job, network/TLS/secret và gate CloudFormation; baseline ghi quyết định D5 đã được duyệt. | Chưa chốt Region code, Instance/AMI/OS/PHP, VPC/Subnet, domain/chứng chỉ, queue/cache, secret service, backup/restore/RPO/RTO và rollback. Chưa có CloudFormation template; `validate-template` và deploy đều `NOT RUN`. |
| NEW-04 | P1 privacy | `PARTIALLY_FIXED` | `KRL-DATA-001` là nguồn lifecycle; `KRL-TD-001` giữ Object Key cho retry; `KRL-API-001` định nghĩa `JOB-ANL-PURGE-001`; AI/Flow/Layout/Test đồng bộ. Server tự xử lý khi app bị kill. | Chưa chạy job, Storage API hay test App Kill/Storage outage. Truy cập bị chặn ở mốc 5 phút theo thiết kế; xóa vật lý trong 5 phút dưới mọi sự cố chưa được chứng minh. Không đánh dấu `FIXED` khi tiêu chí này chưa đạt. |

Không xử lý finding ngoài B6. Audit F07 đúng ở chỗ thiếu tài liệu INF và CloudFormation, nhưng các giá trị `t4g.small`/Ubuntu 24.04/Nginx/PHP 8.3/Supervisor trong action item chỉ là đề xuất, không phải quyết định của nhóm.

## 2. Root cause và thay đổi chính

| Root cause | Trước → sau | Phụ thuộc |
|---|---|---|
| App Lifecycle không bảo đảm server nhận được sự kiện khi App Kill/Offline. | Session `expires_at` cố định từ lúc tạo + 5 phút; API/Queue kiểm trước Read/Save/Provider/Result; Server tự quét Session hết hạn hoặc Terminal qua `JOB-ANL-PURGE-001`. | `FR-AI-001/004` → `SCR-AI-001`/`MOD-AI-001` → `API-DOC-002/004/005`/Job → `TBL-ANL-001～003` → `TC-AI-009`/`TC-SEC-005`. |
| Xóa metadata DB đơn thuần có thể để lại Object không còn tham chiếu. | Dùng Private Storage API xóa và xác nhận Object trước khi Hard Delete Page/Session metadata. Lỗi Storage giữ Terminal metadata tối thiểu để retry/alert; Candidate/Result bị loại khỏi truy cập, ToDo đã lưu độc lập. | `KRL-DATA-001` → `KRL-TD-001` → `KRL-API-001` → `KRL-TS-001` `TC-SEC-004/005`. |
| Baseline có EC2/CloudFormation nhưng chưa có topology và tham số. | Nhóm chốt topology một EC2; tạo INF với trách nhiệm hệ thống và danh sách tham số cần chốt trước template. | Baseline → `KRL-INF-001`; Queue/Purge/Backup references trong Data/TD/API đổi từ `KRL-ADR-001` chính sách Gemini sang INF. |

`API-DOC-004` trả `202 Accepted` sau khi Terminal state được Commit; đây là xác nhận đã nhận yêu cầu purge, chưa phải xác nhận Object đã bị xóa vật lý. Owner Terminal row còn tồn tại trả `410 ANALYSIS_EXPIRED`; sau Hard Delete trả `404 RESOURCE_NOT_FOUND`. Client không phục hồi Transient ở cả hai trường hợp.

## 3. Change log theo file

| File | Vị trí | Trước → sau; lý do |
|---|---|---|
| [baseline](../../2026-10-28_kuralife-design-baseline.md) | Lịch sử B6 cuối file | Ghi topology D5 được duyệt, phạm vi Region US và domain ngắn hạn còn thiếu, quy tắc Server Purge và các TBD thực tế. |
| [KRL-DATA-001](../../sekkeisho/KRL-DATA-001-data-design.md) v0.7 | §4.2/6.1/8 | Từ Purge phụ thuộc Client → cố định hạn Session, Server quét, xóa Object trước metadata, retry/alert, giữ ToDo đã lưu. |
| [KRL-TD-001](../../sekkeisho/KRL-TD-001-table-definition.md) v0.7 | §4.3/6/7/10 | `expires_at` không null, index cho quét hết hạn, Terminal metadata giữ Object Key khi Storage lỗi; trỏ hạ tầng tới INF. |
| [KRL-API-001](../../sekkeisho/KRL-API-001-api-design.md) v0.8 | §6.2/6.3/8/10 | `API-TODO-001` kiểm race với Purge; `API-DOC-002/004` có 410/404/202; thêm `JOB-ANL-PURGE-001`, kiểm hạn trước Provider/Result. |
| [KRL-AI-001](../../sekkeisho/KRL-AI-001-ai-contract.md) v0.6 | §4/8/9 | Tách hạn truy cập 5 phút và xóa Object vật lý; làm rõ Terminal status nội bộ với API 410/404. |
| [KRL-SF-002](../../sekkeisho/KRL-SF-002-screen-flow.md) v0.8 | §7/8/TBD | Phân biệt xóa Local State, API nhận yêu cầu 202 và Server Purge sau App Kill. |
| [KRL-UL-001](../../sekkeisho/KRL-UL-001-screen-layout.md) v0.7 | §4.6/5 | Privacy text nêu Local state và Server cleanup độc lập. |
| [KRL-TS-001](../../sekkeisho/KRL-TS-001-test-specification.md) v0.8 | §5/8/11 | `TC-AI-009`, `TC-SEC-004/005` bao gồm App Kill, deadline, Storage lỗi, retry, race và ToDo đã lưu. Execution vẫn `NOT RUN`. |
| [KRL-INF-001](../../sekkeisho/KRL-INF-001-infrastructure-design.md) v0.1 (mới) | §1–9 | Thiết kế ranh giới một EC2, Supabase/External Service, TLS/Secret, Worker/Scheduler, Backup/Restore và điều kiện tạo CloudFormation template. |

## 4. Verification và regression

- **PASS tĩnh:** 9 file thiết kế/baseline trong phạm vi B6 có link tương đối tồn tại, số cột bảng nhất quán, code fence cân bằng, frontmatter và bảng version khớp. Truy vết `FR-AI-001/004 → Screen → API/Job → TBL-ANL-001～003 → TC-AI-009/TC-SEC-004/005` đã đối chiếu.
- **PASS:** `git diff --check` trên file đã sửa. Cảnh báo LF/CRLF trên Windows không phải lỗi whitespace.
- **`NOT RUN`:** CloudFormation validate/deploy, Laravel Scheduler/Queue, Supabase Storage Object deletion, test App Kill, race, Storage failure, Backup Restore, TLS trên domain thực tế. Chưa có bằng chứng xóa vật lý đúng 5 phút khi dịch vụ lỗi.
- **Regression cần kiểm khi triển khai:** Purge không xóa ToDo/Payment đã lưu; Save và Purge không cùng thắng một Candidate; xóa Account không làm mất Object Key trước khi xóa ảnh; job chạy lại không tạo Object orphan; host đơn lẻ ngừng không được phát Push quá hạn ngày hôm sau.
- Không chỉnh 企画書, PDF, template trường, app code, migration, AWS/Supabase resource; không commit/push/deploy.

## 5. Quyết định còn cần nhóm và gate

1. **F07/D5:** mã AWS Region cụ thể trong US, VPC/Subnet, instance/AMI/OS/PHP, reverse proxy/process manager, queue/cache driver, domain và quyền DNS, cách cấp/gia hạn TLS, SSM hay Secrets Manager và rotation, network egress, monitoring, backup/restore/RPO/RTO, rollback. Người dùng cho biết hiện chưa có các thông tin đó; không tự điền giá trị audit vào `CONFIRMED`.
2. **NEW-04 privacy:** cần kiểm thử thời gian xóa Object thực tế, ngưỡng alert và cách xử lý khi Storage/EC2 ngừng. Thiết kế bảo đảm chặn API ở hạn 5 phút, nhưng không thể cam kết xóa vật lý trong 5 phút dưới outage chỉ bằng Scheduler. Nếu nhóm yêu cầu hard SLA bất kể sự cố, cần chọn thêm cơ chế/hạ tầng có thể chứng minh được trước release.
3. **B2/F04:** vẫn `BLOCKED` do E1 chưa có ảnh gắn nhãn và thiết bị mục tiêu. **B7/F08/F14:** `NOT_STARTED`, còn phụ thuộc B6 và D10.

**Bước tiếp theo:** hoàn tất các tham số D5 và kiểm nguồn Supabase plan/domain để khép F07, sau đó mới tạo CloudFormation template và kiểm tra tĩnh. B7 thực hiện khi các contract nguồn ổn định.

## 6. Nguồn kỹ thuật đã đối chiếu

- [Supabase Storage Delete Objects](https://supabase.com/docs/guides/storage/management/delete-objects): Object phải được xóa qua Storage API; xóa metadata SQL không xóa file vật lý.
- [Laravel Task Scheduling](https://laravel.com/docs/12.x/scheduling): Scheduler có tick định kỳ; cần xác minh đúng Laravel version của dự án khi triển khai.
- [AWS CloudFormation Dynamic References](https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/dynamic-references.html): có hạn chế với `UserData`, nên không đặt secret trong bootstrap template.
- [Supabase Database Backups](https://supabase.com/docs/guides/platform/backups): backup phụ thuộc plan và cần xác nhận trước khi cam kết restore/retention.
