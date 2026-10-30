# KuraLife — Kế hoạch sửa 設計書 sau Audit Round 1

- **Ngày lập:** 2026-10-30
- **Trạng thái:** `PROPOSED — planning only`
- **Phạm vi:** 14 finding trong Round 1 và 4 finding bổ sung phát hiện khi đối chiếu nguồn.
- **Mục đích:** chia việc chỉnh 設計書 thành các batch nhỏ, có thứ tự phụ thuộc và điều kiện kiểm chứng rõ ràng. File này không phê duyệt các mục `TBD`, không phải lệnh bắt đầu code hoặc deploy.

## 1. Cách đọc và nguyên tắc chung

`F01`–`F14` tương ứng `FINDING-01`–`FINDING-14` trong [FINDINGS.md](FINDINGS.md). `NEW-01`–`NEW-04` là finding bổ sung từ lần đối chiếu nguồn; chúng chưa có trong bảng 14 finding của Antigravity. `FX-01`–`FX-17` là mã công việc khắc phục được dùng trong kế hoạch này. Mức P0/P1/P2/P3 bên dưới là mức đánh giá lại theo *module bị ảnh hưởng*, không mặc nhiên là mức của báo cáo audit.

Nguồn quyết định: [baseline](../../2026-10-28_kuralife-design-baseline.md) và quyết định rõ ràng mới nhất của nhóm; tiếp theo là Markdown chính trong [`sekkeisho/`](../../sekkeisho/). [`drafts/`](../../drafts/) giúp đối chiếu, không tự biến nội dung `PROPOSED/TBD` thành `CONFIRMED`. PDF trong `sekkeisho/pdf/` là bản xuất; chỉ cập nhật sau khi nguồn Markdown được duyệt.

Mỗi batch chỉ được đóng khi: (1) quyết định cần thiết được nhóm chốt hoặc mục còn `TBD` được ghi rõ; (2) thay đổi đi từ nguồn đến tài liệu phụ thuộc; (3) ID `FR → Flow → Screen → API → Data → TC` vẫn truy vết được; (4) các tình huống lỗi, privacy và regression liên quan được kiểm tra. **Không sửa toàn bộ 設計書 trong một lượt.**

| Batch | Chủ đề | Finding / Fix chính | Điều kiện bắt đầu | Có thể làm song song |
|---|---|---|---|---|
| **B0** | Chốt quyết định và chuẩn bị bằng chứng | D1–D11; E1 | Bắt đầu ngay; không sửa 設計書 | Có |
| **B1** | Contract AI/API của luồng document | F01, F02, F06, NEW-02, NEW-03; FX-01/02/06/16 | D1, D4 và ranh giới taxonomy D3 | B2 sau khi E1 xong |
| **B2** | Kiểm tra chất lượng ảnh | F04; FX-04 | E1 có kết quả được nhóm chấp thuận | B1 |
| **B3** | Requirements, taxonomy, ngày tháng và user flow | F05, F09, F10, F12, NEW-01; FX-05/09/10/12/15 | D3, D6, D8, D11; phần contract liên quan của B1 ổn định | B4 nếu quyết định riêng đã có |
| **B4** | Payment record và xem ảnh hóa đơn | F11, F13; FX-11/13 | D7, D9 | B3 nếu không sửa chung file tại cùng thời điểm |
| **B5** | Notification | F03; FX-03 | D2, lịch 3/1 ngày JST được giữ nguyên | B4 |
| **B6** | Purge, privacy và infrastructure | F07, NEW-04; FX-07/17 | D5; contract transient và notification đủ để thiết kế queue/scheduler | Chỉ phần thiết kế độc lập |
| **B7** | Sequence, traceability, hồ sơ nộp | F08, F14; FX-08/14, kiểm tra tổng thể | B1–B6 đã ổn định; D10 | Không |

**Thứ tự ưu tiên:** P0 theo module trước (B1 cho dịch toàn văn, B2 cho quality gate); sau đó P1 về contract, taxonomy, payment, notification, purge và deploy; P2/P3 khi nguồn đã ổn định. Batch B3 chứa cả việc P1 và P2 để giữ các thay đổi phụ thuộc gần nhau. B7 là bước tổng hợp, không dùng để che lỗi nguồn còn mở.

## 2. B0 — Quyết định và bằng chứng đầu vào

**Vì sao cần batch này:** một số action item của Antigravity là phương án chưa được nhóm xác nhận. Đặc biệt FCM, `09:00 JST`, các ngưỡng ảnh, danh mục bảy mã, TTL 15 phút và đích điều hướng không được ghi thành `CONFIRMED` chỉ vì xuất hiện trong báo cáo.

| Mã | Cần nhóm quyết định hoặc thử nghiệm | Phương án đề xuất để review, chưa phê duyệt | Mở khóa |
|---|---|---|---|
| D1 | Dịch toàn văn trong cùng lần phân tích hay khi mở modal | Ưu tiên cùng phiên nếu đo được payload/chi phí/TTL phù hợp; nếu không, thiết kế API theo yêu cầu | B1 |
| D2 | Push provider, SDK, giờ gửi, retry, quá hạn | Một gateway cho iOS/Android nếu khả thi; giờ cố định JST; overdue trên UI nếu nhóm đồng ý | B5 |
| D3 | Taxonomy giấy tờ MVP | Chọn nhóm từ 企画書 theo bộ giấy tờ kiểm chứng; giữ `行政/保険/税金` tách riêng | B1, B3 |
| D4 | Mã tiếng Nhật dễ hiểu | `ja_simple` cho `explanation_language`, `ja` cho ngôn ngữ gốc, nếu nhóm đồng ý | B1 |
| D5 | Topology EC2, TLS, queue/scheduler, storage, secret, backup | Chốt sơ đồ và tham số trước instance/AMI/template | B6 |
| D6 | Nơi sở hữu Acceptance Criteria | Một nguồn chính: FL hoặc REQ; TS tham chiếu ID | B3 |
| D7 | TTL và cách lấy lại signed URL | Cấp URL theo yêu cầu, kiểm owner; endpoint mới chỉ khi API hiện hữu không đáp ứng | B4 |
| D8 | Điểm kết thúc khi xử lý 0 hoặc ≥1 candidate | Đề xuất 0 → Home, ≥1 → ToDo list | B3 |
| D9 | Edit/delete payment record độc lập và record mất liên kết ToDo | Đề xuất giữ model record độc lập hiện tại và thao tác đúng một record | B4 |
| D10 | WBS offline có là hồ sơ cần nộp không | Chỉ xuất snapshot có ngày khi đã kiểm nguồn Notion và yêu cầu trường | B7 |
| D11 | `display_name` khi đăng ký | Đề xuất tùy chọn nếu không có yêu cầu hiển thị tên bắt buộc | B3 |
| E1 | Image quality spike | Bộ ảnh có nhãn, thiết bị mục tiêu, false positive/negative, thời gian và RAM; nhóm duyệt ngưỡng sau đo | B2 |

**Điều kiện đóng B0:** từng quyết định có người duyệt, ngày, trạng thái; E1 có dữ liệu hoặc được ghi `NEEDS_EXPERIMENT`. Nếu chưa chốt, batch phụ thuộc vẫn `BLOCKED`; các việc độc lập vẫn tiếp tục được ở mức thiết kế/mock.

## 3. B1 — AI/API contract của luồng document → result → ToDo

**Finding:** F01 (`PARTIALLY_VALID`, P0 cho dịch toàn văn), F02 (`VALID`, P1 truy vết), F06 (`NEEDS_DECISION`, P1), NEW-02 (`VALID`, P1: status), NEW-03 (`VALID`, P1: `due_date`/`due_at`). Đây là **batch sửa đầu tiên được đề xuất** trong lần xác minh Round 1: tối đa bốn cụm nguyên nhân gốc — vòng đời dịch, mã ngôn ngữ, state/field mapping, và Screen ID cũ.

1. Chọn nguồn dữ liệu cho `originalText`/`translatedText` của `MOD-AI-001`; mô tả lỗi dịch, retry, quota, payload dài và thời hạn transient. Không mặc định cần endpoint dịch riêng hay thêm `full_translation` vào dữ liệu lưu lâu dài.
2. Đồng bộ `explanation_language` qua AI input, API validator, prompt, profile/session nếu có, và `TC-AI-001`; phân biệt với `document_language: ja`.
3. Chốt một state machine cho `queued/analyzing/result hoặc completed/error/cancelled/expired`; quy định state nào được trả qua polling. Chỉ rõ mapping output AI `due_date` sang internal/API/DB `due_at`, gồm `null` và timezone.
4. Thay `SCR-AI-002/003/004` trong bảng traceability AI bằng `SCR-DOC-001/002`, `SCR-AI-001`, `MOD-TODO-001` đúng vai trò; không xóa các bản nháp lịch sử chỉ để đạt kiểm tra chuỗi.

**Nguồn cần sửa:** `KRL-AI-001`; định nghĩa chung/contract trong `KRL-API-001` và `KRL-DATA-001` khi có thay đổi state/field. **Phụ thuộc:** `KRL-TD-001`, `KRL-UL-001`, `KRL-SF-002`, `KRL-TS-001`, baseline khi quyết định D1/D4 được chốt. **Trace:** `FR-AI-001/004/005`, `FR-DOC-001`, `FR-TODO-001`; `API-DOC-001/002`, `API-TODO-001`; `TBL-ANL-*`; `TC-AI-001/002/012`.

**Rủi ro regression:** polling kẹt vì trạng thái khác nhau, ngày bị mất khi lưu, API trả 422, nguyên văn/bản dịch tồn tại quá TTL hoặc hiển thị nhầm ngôn ngữ. **Kiểm chứng:** contract test cho từng state, ngôn ngữ, ngày và `null`; modal có dữ liệu/lỗi rõ ràng; screen ID đều trỏ tới UI hiện hành. Taxonomy chỉ được đồng bộ sau D3 và hoàn tất ở B3.

## 4. B2 — Image quality gate

**Finding:** F04 (`NEEDS_EXPERIMENT`, P0 riêng `FR-DOC-002`). 企画書 nói rõ mục phát hiện và độ chính xác phải qua 技術検証; `OK/注意/NG` trong 画面設計 và TS là hành vi mong muốn, chưa phải thuật toán đã được chứng minh.

**Việc cần làm sau E1:** ghi mục nào thực sự phát hiện được, điều kiện `OK/注意/NG`, xử lý mỗi trang, recapture và quyền gửi khi `注意`; sửa `KRL-SF-001-screen-list-v0.2`, `KRL-SF-002`, `KRL-UL-001`, API validation và `KRL-TS-001`. Không sao chép ngưỡng Laplacian/luminance của audit khi chưa đo.

**Trace:** `FR-DOC-002` → `SCR-DOC-002` → `API-DOC-001` → `analysis_pages.quality_status` → `TC-DOC-004/005/006`. **Rủi ro regression:** chặn ảnh hợp lệ hoặc gửi ảnh không đọc được. **Kiểm chứng:** bộ ảnh có nhãn, kết quả theo thiết bị, false positive/negative, thời gian và RAM; test `注意` chỉ gửi sau xác nhận, `NG` không gửi.

## 5. B3 — Requirements, taxonomy, ngày tháng và user flow

**Finding:** F05 (`NEEDS_DECISION`, P1), F09 (`PARTIALLY_VALID`, P2), F10 (`VALID`, P2), F12 (`NEEDS_DECISION`, P2), NEW-01 (`PARTIALLY_VALID`, P2). Các mục này liên quan tới nguồn định nghĩa nghiệp vụ và acceptance, nên sửa nguồn trước tài liệu phụ thuộc.

1. Theo D3, định nghĩa category code/label và `unknown` ở nguồn yêu cầu/logical model; cập nhật seed `categories`, enum/schema AI, UI và test. 企画書 có `学校`, `住居・家賃`, `公共料金`, nhưng chưa mặc nhiên chốt chính xác bảy mã của audit.
2. Theo D6, đưa các AC tiếng Nhật đã rà soát vào **một** nguồn chính; nối `FR → AC → TC`. Draft FL là tư liệu, không phải tập AC đã duyệt. Giữ nguyên `TBD` chưa được quyết định.
3. Với F10, đặc tả chuyển 和暦 sang ISO, ngày thiếu năm, ngày vô hiệu và trường hợp không chắc chắn; liên kết với mapping `due_at` của B1.
4. Theo D8, chốt 0/≥1 ToDo sau khi xử lý candidate, cách hủy session/candidate chưa lưu và hành vi back; bảo toàn ToDo đã lưu.
5. Theo D11, chốt giá trị `display_name` lúc đăng ký hoặc cho phép profile chưa có tên; đồng bộ form, API, data và test.

**Nguồn cần sửa:** `KRL-FL-001` hoặc `KRL-REQ-001` nếu nhóm chọn, `KRL-DATA-001`, `KRL-SF-002`. **Phụ thuộc:** `KRL-TD-001`, `KRL-AI-001`, `KRL-API-001`, `KRL-SF-001-screen-list-v0.2`, `KRL-UL-001`, `KRL-TS-001`. **Trace:** `FR-AI-002/005`, `FR-TODO-001`, `FR-AUTH-001`; `API-DOC-002`, `API-DOC-004`, `API-AUTH-001`; `TBL-CAT-001`, `TBL-USER-002`; `TC-AI-002/010/012`, `TC-TODO-003/006`, auth tests.

**Rủi ro regression:** category code sai giữa AI/DB/UI; AC draft bị nâng thành yêu cầu; ngày sai kéo theo notification; mất ToDo khi rời flow; đăng ký tạo profile thiếu giá trị. **Kiểm chứng:** cùng một taxonomy qua mọi lớp; FR/AC/TC không đứt; test 0, một phần và tất cả candidate; test ngày 和暦 và đăng ký/profile.

## 6. B4 — Payment record và ảnh hóa đơn

**Finding:** F13 (`PARTIALLY_VALID`, P1) và F11 (`PARTIALLY_VALID`, P2). `KRL-DATA-001` cho `PaymentRecord` không liên kết ToDo; `KRL-TD-001` dùng FK `SET NULL`. Vì vậy không áp dụng đề xuất của audit rằng mọi payment record luôn gắn ToDo.

**Việc cần làm sau D7/D9:** chốt vòng đời sửa/xóa đúng một payment record, nhất là record có `todo_id = null`; nêu ảnh hưởng lên Dashboard và lịch sử. Chốt TTL signed URL, kiểm ownership và cách cấp lại URL khi người dùng mở ảnh sau khi link hết hạn. Chỉ thêm endpoint khi API hiện có không đủ.

**Nguồn cần sửa:** `KRL-DATA-001`; **phụ thuộc:** `KRL-TD-001`, `KRL-API-001`, `KRL-SF-001-screen-list-v0.2`, `KRL-UL-001`, `KRL-TS-001`. **Trace:** `FR-PAY-001/002`, `FR-DASH-001`; `API-HOME-001/002`, `API-IMG-001` và API record nếu được duyệt; `TBL-PAY-001`, `TBL-IMG-001`; `TC-PAY-001–004`, `TC-SEC-003`.

**Rủi ro regression:** gộp/xóa nhầm nhiều khoản cùng loại trong tháng; mất history khi xóa ToDo; signed URL bị lộ hoặc quá hạn khi xem. **Kiểm chứng:** nhiều record cùng tháng giữ độc lập; sửa/xóa một record không ảnh hưởng record khác; user khác không lấy ảnh; URL hết hạn được cấp lại khi cần.

## 7. B5 — Notification

**Finding:** F03 (`NEEDS_DECISION`, P1 riêng push). Giữ các quyết định `CONFIRMED`: mốc trước hạn 3 ngày và 1 ngày, dựa trên JST; permission bị từ chối không chặn lưu ToDo. Chưa chốt provider, SDK, giờ gửi trong ngày, retry và xử lý quá hạn.

**Việc cần làm sau D2:** xác định device token lifecycle, permission/app setting, lịch dispatch và hủy khi hoàn thành/sửa hạn, trạng thái delivery, idempotency, retry và overdue. Ghi quyết định vận hành vào baseline trước khi đồng bộ các thiết kế.

**Nguồn cần sửa:** baseline và `KRL-DATA-001`; **phụ thuộc:** `KRL-TD-001`, `KRL-API-001`, `KRL-SF-002`, `KRL-UL-001`, `KRL-TS-001`, INF của B6. **Trace:** `FR-NOT-001` → Profile/Home → `API-NOTIF-001/002` và dispatch job → `TBL-NOTIF-*`, `user_devices` → `TC-NOT-001–003`.

**Rủi ro regression:** gửi lặp, sai ngày JST, gửi sau completed, gửi khi permission/app setting OFF. **Kiểm chứng:** test biên 3 ngày/1 ngày, sửa hạn, due unknown, completed, permission OFF, delivery retry/idempotency. `09:00 JST` và FCM vẫn là phương án, không phải acceptance mặc định.

## 8. B6 — Purge/privacy và hạ tầng

**Finding:** NEW-04 (`PARTIALLY_VALID`, P1 privacy) và F07 (`PARTIALLY_VALID`, P1 deployment). Quy tắc xóa transient sau tối đa 5 phút đã có, nhưng chưa có cơ chế server bảo đảm việc xóa khi app bị kill. CloudFormation/INF chưa có vì các tham số vận hành vẫn `TBD`.

1. Đặc tả purge job/scheduler phía server cho session, page, candidate và temporary object; xử lý job chạy lại, storage lỗi và saved ToDo không bị xóa. Không dựa riêng vào sự kiện lifecycle của React Native.
2. Theo D5, thiết kế ranh giới EC2, queue, scheduler, network/TLS, storage, secret, backup/restore và rollback trong `KRL-INF-001`; sau đó mới chuẩn bị CloudFormation. Không tự chốt instance, OS hoặc PHP version theo báo cáo audit.

**Nguồn cần sửa:** `KRL-DATA-001`, `KRL-TD-001`, baseline và INF mới; **phụ thuộc:** `KRL-API-001`, `KRL-TS-001`, template CloudFormation sau khi INF được duyệt. **Trace:** `FR-AI-001`, `FR-AUTH-003`, `FR-NOT-001`; `TBL-ANL-*`, account deletion, storage; `TC-AI-009`, `TC-SEC-004/005`.

**Rủi ro regression:** còn ảnh/PII sau TTL, xóa nhầm ToDo, scheduler không chạy, secret lộ, deploy không rollback được. **Kiểm chứng thiết kế:** lifecycle và job có owner/TTL/error policy; test plan cho app kill, purge lặp, storage failure, restore và account deletion. Khi triển khai sau này mới chạy validate-template/deploy thử; file kế hoạch này không tuyên bố đã kiểm chứng runtime.

## 9. B7 — Sequence, traceability và hồ sơ nộp

**Finding:** F08 (`PARTIALLY_VALID`, P2) và F14 (`PARTIALLY_VALID`, P3). Sequence diagram chưa có, nhưng chưa có bằng chứng trường bắt buộc nộp đúng một tài liệu `KRL-SQ-001`. WBS hiện chỉ là link Notion; không thể dựng lại nội dung từ link khi chưa xem nguồn.

**Việc cần làm:** sau khi contract ổn định, chọn các flow cần sequence (AI bất đồng bộ, retry/purge, image save partial failure, account deletion nếu cần) và nối message với API/state/data hiện hành. Theo D10, xuất WBS có ngày và nguồn nếu nhóm/trường cần bản offline. Sau cùng đối chiếu toàn bộ 18 finding, version/status, FR/AC/Screen/API/Data/TC, rồi mới xuất PDF đã cập nhật và yêu cầu Round 2.

**Nguồn cần tạo:** `KRL-SQ-001` và `KRL-WBS-001` **nếu được xác nhận**. **Phụ thuộc:** tất cả tài liệu được sửa ở B1–B6, `KRL-TS-001` và yêu cầu nộp của trường. **Rủi ro regression:** sequence thành sơ đồ lỗi thời, WBS snapshot cũ, PDF không khớp Markdown. **Kiểm chứng:** mỗi message/API/state trong sơ đồ tồn tại trong nguồn, mọi finding có trạng thái và bằng chứng đóng riêng; PDF được render/QA sau khi nguồn được duyệt. Điểm audit không tự tăng bằng việc thêm hồ sơ.

## 10. Bảng bao phủ và gate cuối

| Batch chính | Finding | Fix |
|---|---|---|
| B1 | F01, F02, F06, NEW-02, NEW-03 | FX-01, FX-02, FX-06, FX-16 |
| B2 | F04 | FX-04 |
| B3 | F05, F09, F10, F12, NEW-01 | FX-05, FX-09, FX-10, FX-12, FX-15 |
| B4 | F11, F13 | FX-11, FX-13 |
| B5 | F03 | FX-03 |
| B6 | F07, NEW-04 | FX-07, FX-17 |
| B7 | F08, F14 | FX-08, FX-14 |

F10 phụ thuộc mapping ngày của B1; F05 phụ thuộc quyết định D3 trước B1 nhưng chỉ được hoàn tất một lần ở B3. F13 thuộc B4 là finding chính cho payment; các tác động data lifecycle nằm trong cùng batch. NEW-04 thuộc B6 là finding chính cho purge/privacy; notification chỉ dùng chung scheduler sau khi contract riêng của B5 đã chốt.

**Implementation gate:** dịch toàn văn, quality gate, push thật, payment mutation độc lập và deploy AWS vẫn bị chặn ở đúng module của chúng. Đăng ký/đăng nhập, capture đa trang không có quality gate, Dashboard/ToDo bằng mock có thể được thiết kế hoặc triển khai độc lập **sau khi nhóm cho phép bước code**. Kế hoạch này chỉ tổ chức việc sửa 設計書; không phê duyệt code, cloud resource hay sử dụng giấy tờ có PII thật với provider AI.
