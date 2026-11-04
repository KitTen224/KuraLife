# KuraLife — Implementation Readiness Gate và kế hoạch bắt đầu lập trình

- **Ngày đánh giá:** 2026-10-30 (JST)
- **Trạng thái:** Kế hoạch làm việc theo module; chưa đóng băng Implementation Baseline, chưa bắt đầu code.
- **Phạm vi kiểm chứng:** 設計書 Markdown hiện tại, quyết định đã xác nhận, Audit Round 1 và Round 2. Đây là đánh giá tài liệu; chưa chạy ứng dụng, migration, AI, FCM, Supabase hay AWS.
- **Quy tắc thực hiện:** Làm từng phần. Trước mỗi phần, đọc lại nguồn và trạng thái Git; chỉ hỏi người dùng về thông tin thực sự còn thiếu cho phần đó. Không tự chuyển `TBD`/`PROPOSED` thành `CONFIRMED`.

## 1. Kết luận và cách đọc gate

**Chưa đủ điều kiện lập trình toàn bộ MVP như một luồng tích hợp.** Có thể bắt đầu mã cục bộ cho các phần độc lập: schema/migration cục bộ, Auth/Profile cơ bản, camera và xem lại ảnh, ToDo CRUD, Payment record và Dashboard. Luồng kiểm tra chất lượng ảnh (`F04/E1`) và triển khai AWS (`F07`) đang `FAIL`. AI Vision, dịch toàn văn, invoice Storage, notification và purge chỉ `CONDITIONAL` trong phạm vi mock, contract, logic độc lập hoặc PoC an toàn.

`Readiness Score` dưới đây là nhận định **1–5 về khả năng bắt đầu code theo thiết kế**, không phải điểm audit hay kết quả chạy thử. `PASS` không có nghĩa là đã test hoặc đủ điều kiện release. Điểm tổng `87.90/100` của Round 2 không tự mở gate. [TS](../sekkeisho/KRL-TS-001-test-specification.md) §13 ghi tất cả nhóm test là `NOT RUN`.

| Module | Readiness Score | P0/P1 | Remaining TBD | Technical Risks | Gate Status | Reason |
|---|---:|---|---|---|---|---|
| Schema, seed, migration cục bộ | 4/5 | F05, NEW-03 đã xử lý ở thiết kế | Supabase connection, DB role/RLS, queue/cache driver | Migration và phân quyền chưa chạy | `PASS` | [DATA](../sekkeisho/KRL-DATA-001-data-design.md) v0.7 và [TD](../sekkeisho/KRL-TD-001-table-definition.md) v0.7 đủ làm nguồn viết schema cục bộ; chưa áp dụng lên DB thật. |
| Auth, session, Profile cơ bản | 4/5 | NEW-01 đã xử lý; F09 còn mở | Response/token chi tiết, secure storage khi ghép app | Ownership, token hết hạn, logout đa thiết bị | `PASS` | `display_name` tùy chọn; Account deletion được xét riêng. |
| Camera đa trang, xem lại ảnh | 4/5 | F04 ảnh hưởng bước kiểm chất lượng | Thiết bị mục tiêu và kết quả E1 | Quyền camera, ảnh lớn, app bị đóng | `PASS` | Có thể xây UI và lưu tạm cục bộ, chưa gắn trạng thái ảnh đạt chất lượng. |
| Kiểm tra chất lượng ảnh | 1/5 | **F04 P0 mở** | Ảnh có nhãn, thiết bị, ngưỡng và tiêu chí chấp nhận E1 | Từ chối sai/chấp nhận sai theo thiết bị | `FAIL` | [Protocol E1](round-01/B2_IMAGE_QUALITY_SPIKE.md) có, thử nghiệm `NOT RUN`; không dùng ngưỡng giả thuyết của audit như quyết định. |
| AI Vision: session, adapter, parser | 3/5 | NEW-02/03 đã xử lý; F09 còn mở | Provider data-use, bộ ảnh đánh giá, latency/cost đo thực | Quota, timeout, sai kết quả, PII | `CONDITIONAL` | Có thể viết contract, mock, state machine và parser; giấy tờ thật cần privacy gate và PoC. |
| Dịch toàn văn on-demand | 2/5 | **F01 P0 xử lý một phần** | Độ trễ, giới hạn nhiều trang, chi phí | Timeout, phiên hết hạn, kết quả dài | `CONDITIONAL` | `API-DOC-005` và schema có; chỉ bắt đầu interface/mock và PoC an toàn. |
| Candidate → ToDo | 3/5 | F09 còn mở | Response và replay/idempotency chi tiết | Lưu trùng, race khi session hết hạn | `CONDITIONAL` | ToDo CRUD độc lập có thể làm; lưu Candidate tích hợp cần chốt transaction và ownership. |
| ToDo CRUD và lịch sử | 4/5 | F09 còn mở | Response phân trang | Sửa/xóa đồng thời, ngày hạn `null` | `PASS` | Trace FR→Screen→API→Data→Test đã có ở cấp nhóm. |
| Payment record và Dashboard | 4/5 | F13 đã xử lý; F09 còn mở | Response, quy tắc tính tổng chi tiết | Record còn tồn tại sau khi xóa ToDo | `PASS` | Payment record sửa/xóa độc lập, `todo_id` có thể `NULL`. |
| Ảnh hóa đơn/private Storage | 3/5 | F11 đã xử lý ở thiết kế | Storage connection, cache/thu hồi thực tế | Signed URL 5 phút có thể bị cache lâu hơn | `CONDITIONAL` | Có thể làm owner check và contract; cần PoC private bucket, hết hạn URL, lỗi lưu ảnh một phần. |
| Notification | 3/5 | F03 đã xử lý ở thiết kế | FCM/APNs credential, native setup, scheduler | Gửi trùng, token hỏng, sai 09:00 JST | `CONDITIONAL` | Có thể làm lịch, state và mock provider; chưa chứng minh push trên thiết bị thật. |
| Account deletion và transient purge | 2/5 | **NEW-04 P1 xử lý một phần** | Queue/scheduler, backup/restore và độ trễ purge thực tế | Dữ liệu tồn dư khi host/Storage lỗi | `CONDITIONAL` | Có thể viết job và test harness; chưa xác nhận xóa vật lý hoặc privacy gate. |
| AWS EC2, TLS, CloudFormation | 1/5 | **F07 P1 mở** | Region code, VPC/subnet, domain/DNS/TLS, instance, runtime, secrets, backup, monitoring | Một EC2 là điểm lỗi chung; kết nối/khôi phục chưa thử | `FAIL` | [INF](../sekkeisho/KRL-INF-001-infrastructure-design.md) v0.1 chỉ chốt topology một EC2; template chưa có. |

**P0/P1 còn mở:** F04, F01, F07, F08, F09 và NEW-04. F08 là render/QA của [SQ](../sekkeisho/KRL-SQ-001-sequence-diagram.md), không trực tiếp chặn mã cục bộ. F09 là 90 Acceptance Criteria còn `PROPOSED`; không dùng chúng như kết quả nghiệm thu đã duyệt. Các sửa F02/F03/F05/F06/F10/F11/F12/F13/NEW-01/NEW-02/NEW-03 đã rõ ở **mức thiết kế**, chưa có runtime PASS.

## 2. Nguồn thiết kế và điểm cần cảnh giác

| Phạm vi | Implementation Baseline **đề xuất** | Giới hạn |
|---|---|---|
| Quyết định nhóm | [Design baseline](../2026-10-28_kuralife-design-baseline.md) | Ưu tiên quyết định mới nhất rõ ràng của nhóm. |
| Requirement/UI | [FL v0.4](../sekkeisho/KRL-FL-001-function-list.md), [SF-001 v0.5](../sekkeisho/KRL-SF-001-screen-list-v0.2.md), [SF-002 v0.8](../sekkeisho/KRL-SF-002-screen-flow.md), [UL v0.7](../sekkeisho/KRL-UL-001-screen-layout.md) | Tên file SF-001 có hậu tố `v0.2`, nhưng frontmatter hiện hành là v0.5; SF-001 v0.1 cũ không làm nguồn code. |
| API/AI | [API v0.8](../sekkeisho/KRL-API-001-api-design.md), [AI v0.6](../sekkeisho/KRL-AI-001-ai-contract.md), [ADR v0.3](../sekkeisho/KRL-ADR-001-gemini-development-policy.md) | Cần đóng băng payload phản hồi trước khi chia FE/BE; provider thực tế chưa thử. |
| Data/Test | DATA v0.7, TD v0.7, [TS v0.8](../sekkeisho/KRL-TS-001-test-specification.md) | Test data mô tả trong TS chưa phải bộ dữ liệu thực; mọi nhóm test `NOT RUN`. |
| Hạ tầng/sequence | INF v0.1, SQ v0.1 | `Draft/partial`; không coi là deployment baseline hoặc sơ đồ đã render PASS. |

Trace Requirement → Screen → API → Data → Test đã có ở cấp nhóm chức năng trong FL, SF-001, API, TD và TS. Khi chia việc phải chốt các payload và edge case còn thiếu; không suy diễn rằng trace cấp nhóm đã bảo đảm mọi request/response chạy được.

**Sai lệch phải tránh trong Audit Round 2 v2.1:** `due_date` từ AI map 1:1 sang `due_at` dạng `date` hoặc `null`; không thêm `23:59:59`, timezone hay lưu `timestamptz` cho hạn ToDo. [CODEX_VERIFICATION](round-02/CODEX_VERIFICATION.md) §6 đối chiếu lỗi này, tiêu chí E1 bị tự chốt, tên Nginx chưa được xác nhận, và các version/link sai. PDF là artifact nộp/in, chưa được đối chiếu hết với Markdown.

Các quyết định **đã xác nhận**, không hỏi lại nếu không xuất hiện thay đổi mới: 7 category MVP; `display_name` tùy chọn; 0 ToDo được lưu → Home, ≥1 → ToDo list; Payment record giữ lại và sửa/xóa riêng khi ToDo bị xóa; signed URL xem ảnh hóa đơn 5 phút; FCM 09:00 JST vào 3 và 1 ngày trước hạn, quá hạn chỉ báo trong app; hai mốc cố định trong MVP; topology một EC2; AWS Region thuộc Mỹ nhưng code cụ thể chưa chọn; WBS giữ link hiện tại.

## 3. Thứ tự thực hiện và điểm hỏi thông tin

| Bước | Việc có thể bắt đầu | Điều kiện/đầu vào cần kiểm tra **khi bắt đầu bước** | Mốc hoàn thành có thể kiểm chứng |
|---|---|---|---|
| **0. Contract freeze** | Đối chiếu và chốt giao diện FE/BE từ nguồn hiện hành. | Nếu payload/edge case ảnh hưởng nghiệp vụ chưa có quyết định, hỏi đúng trường hợp đó; rà soát 90 AC với nhóm trước khi dùng làm acceptance chính thức. | Bộ contract có version, field type, response/error và owner; nhóm biết chỗ nào vẫn `TBD`. |
| **1. Nền cục bộ** | Schema/seed, Auth/Profile, camera/review, ToDo CRUD, Payment record/Dashboard với mock ở biên chưa mở. | Kiểm tra toolchain, thiết bị dev và Git hiện tại; lựa chọn thư viện chỉ sau khi kiểm tra tương thích. Chưa cần chờ domain/AWS. | Build/test cục bộ và trace từng FR tương ứng; chưa tuyên bố E2E toàn MVP. |
| **2. E1 ảnh giấy tờ** | Thu thập/gắn nhãn ảnh, PoC trên thiết bị; sau đó mới chọn detector và ngưỡng. | **Hỏi người dùng khi đến bước này:** ảnh giấy tờ đã ẩn PII (đạt/mờ/tối/lóa/cắt), thiết bị iOS/Android mục tiêu, số mẫu và mức sai số nhóm chấp nhận. Nếu vẫn chưa có, chỉ chuẩn bị protocol; F04 tiếp tục `FAIL`. | Có manifest, nhãn, confusion matrix, latency/RAM trên thiết bị và quyết định nhóm về `OK/注意/NG`. |
| **3. AI Vision và dịch** | Adapter/parser/mock, PoC tài liệu nhiều trang đã ẩn danh. | Hỏi bộ mẫu, giới hạn ngân sách và quyết định data-use/retention trước khi dùng tài liệu thật; không yêu cầu người dùng dán secret vào chat. | Đo structured output, đúng schema, latency/quota/cost, lỗi và privacy gate. |
| **4. Supabase Storage và notification** | Owner check, image API, lịch notification, mock provider. | Khi ghép thật: hỏi Supabase plan/network phù hợp; Firebase project và thiết bị test, quyền cấu hình APNs/iOS. Credentials cần cung cấp qua kênh bí mật phù hợp. | Thử DB/Storage private, URL hết hạn/cache, FCM Android/iOS, lịch 09:00 JST và retry/token lỗi. |
| **5. Purge, account deletion, AWS** | Job/test harness, thiết kế vận hành và template sau khi đủ tham số. | Hỏi Region code, VPC/subnet, domain/DNS/TLS, instance/budget, runtime, secrets, Supabase backup/restore và yêu cầu RPO/RTO khi bước này bắt đầu. | Static validation template, deploy thử, đo purge lúc lỗi, backup/restore và rollback. |
| **6. Tích hợp và acceptance** | Ghép luồng chính, chạy test theo TS, review AC và xuất tài liệu nộp. | Chỉ dùng AC đã được nhóm duyệt; kiểm tra lại các `TBD` phát sinh từ PoC. | E2E có evidence, P0/P1 release gate đạt, PDF/sơ đồ được QA nếu nộp trường. |

Không hỏi tất cả thông tin ở Bước 2–5 ngay từ đầu. Khi một bước được người dùng yêu cầu triển khai, kiểm tra lại tài liệu, version, Git tree và đầu vào của riêng bước đó; thiếu gì thì nêu tác động và hỏi đúng thông tin ấy trước phần phụ thuộc.

## 4. API contract cần đóng băng trước khi chia việc

1. Quy ước chung: `/api/v1`, auth token, error envelope, mã lỗi, phân trang, `Idempotency-Key` (phạm vi, thời hạn, replay response) và `X-Request-Id`.
2. Auth: register/login/session/logout, `display_name` tùy chọn, hình dạng response/token và trường hợp token hết hạn.
3. Analysis: upload trang, session/status/candidate/result, lưu Candidate, dịch on-demand; ownership, expiry, retry và xử lý lỗi. `due_at` là `date nullable`; category đúng 7 mã; `explanation_language` theo AI Contract.
4. ToDo/Payment: CRUD, response list/detail, tổng Dashboard, Payment record vẫn tồn tại khi ToDo bị xóa, idempotency khi lưu Candidate.
5. Invoice image: API theo image ID, private bucket, owner check, signed URL 300 giây, kết quả khi ảnh lưu thất bại nhưng ToDo/Payment đã lưu.
6. Notification: đăng ký/xóa device, preference, gửi 09:00 JST ở mốc 3/1 ngày, retry và token invalid; không push quá hạn.

## 5. Chia việc song song cho sáu người — đề xuất

| Người | Phần việc ban đầu | Phối hợp bắt buộc |
|---|---|---|
| 1 | Laravel Data/Auth/Profile | Chốt Auth contract với người 3; DB role với người 6. |
| 2 | Laravel ToDo/Payment/Image API | Chốt response với người 4; Storage PoC với người 6. |
| 3 | React Native Auth/camera/review | E1 cùng người 5; không chọn ngưỡng trước phép đo. |
| 4 | React Native ToDo/Dashboard/Payment | Dùng mock và cùng contract với người 2. |
| 5 | AI adapter/translation PoC và E1 | Kiểm privacy, schema, latency/cost; phối hợp người 3. |
| 6 | Notification/infra PoC, tích hợp và vận hành | FCM/APNs, Supabase–EC2, queue/scheduler/purge; phối hợp cả nhóm. |

Chia này là **đề xuất phân công**, chưa phải quyết định nhân sự của nhóm. Mỗi người chịu trách nhiệm test phần mình; không dùng việc chia vai trò để bỏ qua review chéo của contract và bảo mật.

## 6. Proof of concept và test đầu tiên

**PoC cần evidence thực:** E1 ảnh giấy tờ trên thiết bị; Gemini Vision/translation nhiều trang đã ẩn PII; kết nối EC2–Supabase PostgreSQL và private Storage/signed URL/cache; FCM trên Android và iOS/APNs; queue/scheduler/purge khi app bị kill hoặc host/Storage lỗi; account deletion và backup/restore. Tài liệu thiết kế không thay thế phép thử trên stack React Native + Laravel + Supabase PostgreSQL + EC2.

**Thứ tự test ban đầu:** Auth và ownership (`TC-AUTH-*`, `TC-SEC-001`); AI date/category/state (`TC-AI-015/016/017`); Candidate save/idempotency (`TC-TODO-008/009`); Payment/image partial failure (`TC-PAY-004–007`); purge (`TC-AI-009`, `TC-SEC-005`); notification (`TC-NOT-*`); image quality (`TC-DOC-004/005/006`) sau khi có dữ liệu E1. Danh sách là thứ tự đề xuất, **chưa có test nào PASS**.

## 7. Quy tắc cập nhật kế hoạch

- Khi nhóm xác nhận một `TBD`, ghi nguồn quyết định, ngày, tài liệu chịu ảnh hưởng và test cần bổ sung; không tự thay đổi yêu cầu CONFIRMED hay phạm vi MVP.
- Khi PoC thất bại, giữ gate `CONDITIONAL`/`FAIL`, nêu bằng chứng và phương án cho nhóm chọn; không nâng trạng thái chỉ vì đã viết mã.
- Khi một module chuyển sang `PASS` hoặc được nghiệm thu, yêu cầu evidence cụ thể: contract đã chốt, test đã chạy, môi trường/thiết bị và kết quả. `PASS` ở bảng hiện tại chỉ là **gate bắt đầu code**, không phải release gate.
- File này là kế hoạch tại thời điểm đánh giá, không tự động thay thế 設計書, quyết định baseline, hoặc báo cáo test mới hơn.
