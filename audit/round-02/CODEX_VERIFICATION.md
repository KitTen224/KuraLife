# KuraLife — Xác minh độc lập Audit Round 2

> **Cập nhật sau bản sửa v2.1 (2026-10-30):** Các mục §1–5 dưới đây là phản biện đối với **bản Round 2 ban đầu**. Ba báo cáo đã được sửa sau đó; kết quả tái kiểm và các lỗi còn lại nằm ở [§6](#6-tái-kiểm-bản-sửa-v21). Không dùng kết luận cũ về 91.30 để mô tả bản v2.1.

- **Ngày đối chiếu:** 2026-10-30.
- **Phạm vi:** đọc ba báo cáo trong `audit/round-02/`; đối chiếu ID với [findings Round 1](../round-01/FINDINGS.md), [batch plan](../round-01/REMEDIATION_BATCH_PLAN.md), [baseline](../../2026-10-28_kuralife-design-baseline.md), 設計書 hiện tại và báo cáo B1–B7. Đây là review tài liệu, không chạy app, migration, Gemini, AWS hay test thiết bị.
- **Kết luận:** **Không chấp nhận** `91.30/100`, `CONDITIONALLY_READY`, `11/12 IMPLEMENTABLE` hoặc trạng thái `RESOLVED` trong [README Round 2](README.md) làm implementation gate. Báo cáo đang trộn ID và bằng chứng từ một baseline khác. Việc không chấp nhận báo cáo **không** có nghĩa mọi sửa đổi Round 1 đều sai.
- **Git lúc bắt đầu:** `main`; chỉ `audit/round-02/` là thư mục mới chưa tracked. Không sửa ba file audit gốc hoặc 設計書.

## 1. Sai lệch có thể kiểm tra trực tiếp

| Vấn đề | Báo cáo Round 2 | Nguồn hiện tại / tác động |
|---|---|---|
| Finding ID bị đổi nghĩa | F06 là URL TTL; F10 là language; F11 là Wareki; F12 là optimistic lock; F13 là PII logging; F14 là Next.js. `NEW-01`–`04` cũng mang chủ đề khác. | [FINDINGS Round 1](../round-01/FINDINGS.md) ghi F06 = mã ngôn ngữ, F10 = Wareki, F11 = URL ảnh hóa đơn, F12 = điểm điều hướng Candidate, F13 = Payment record, F14 = WBS. [Batch plan](../round-01/REMEDIATION_BATCH_PLAN.md) ghi NEW-01 = `display_name`, NEW-02 = Session status, NEW-03 = `due_date`/`due_at`, NEW-04 = transient purge. Không thể tính tỷ lệ đóng finding khi ID đã đổi nghĩa. |
| Source version và nội dung không tồn tại | `KRL-API-001` v0.4, `KRL-TD-001` v0.4, `KRL-INF-001` v0.3, `KRL-SQ-001` v0.3; 10 category; `SCR-DOC-003/004`; model Gemini 2.5 Flash; receipt URL 24 giờ. | Frontmatter hiện tại lần lượt là API v0.8, TD v0.7, INF v0.1, SQ v0.1. [Data](../../sekkeisho/KRL-DATA-001-data-design.md) có **7** category đã được nhóm duyệt; [API](../../sekkeisho/KRL-API-001-api-design.md) dùng `POST /analysis-sessions`, `API-DOC-005`, Gemini `gemini-3.8-flash` và URL ảnh hóa đơn **300 giây**. [Screen List hiện hành](../../sekkeisho/KRL-SF-001-screen-list-v0.2.md) dùng `SCR-AI-001`/Modal, không có các Screen ID mới mà báo cáo hướng dẫn code. |
| Quy tắc push trái quyết định nhóm | Round 2 nói gửi đúng hạn và quá hạn 7 ngày, lưu `fcm_token` ở `user_profiles`. | [Baseline B5](../../2026-10-28_kuralife-design-baseline.md) chốt **chỉ trước hạn 3 và 1 ngày lúc 09:00 JST**; quá hạn chỉ cảnh báo trong app. [TD](../../sekkeisho/KRL-TD-001-table-definition.md) giữ token được mã hóa trong `user_devices`, không đặt `fcm_token` ở profile. Hướng dẫn code Round 2 sẽ tạo hành vi và schema sai. |
| Kết quả render SQ bị khẳng định quá mức | Round 2 nói 5 sơ đồ `SQ-001`–`005` v0.3 đã render 100%. | [SQ hiện tại](../../sekkeisho/KRL-SQ-001-sequence-diagram.md) là v0.1 với `SQ-ANL-001/002/003`, `SQ-PAY-001`, `SQ-ACC-001`. [B7 report](../round-01/B7_REMEDIATION_REPORT.md) ghi render `NOT RUN`, F08 `PARTIALLY_FIXED`. |
| Điểm và số lượng tự mâu thuẫn | README ghi 14 `RESOLVED` nhưng liệt kê 15 ID; tổng trạng thái ghi 14+1+1+1+2 = 19 dù bảng có 20 dòng. Điểm tổng là 91.30. | Với chính 9 điểm và trọng số trong README, tổng quy đổi là **93.90**, không phải 91.30. Vì các điểm thành phần dựa trên bằng chứng sai, **93.90 cũng không phải điểm chất lượng được xác nhận**. |

## 2. Đối chiếu 18 finding gốc/phát sinh

`Trạng thái nguồn` dưới đây là **tình trạng thiết kế theo tài liệu và báo cáo B1–B7**, không phải kết quả kiểm thử ứng dụng. Không đồng nhất `FIXED ở mức thiết kế` với runtime PASS.

| ID | Nhận định Round 2 và lỗi bằng chứng | Trạng thái nguồn cần dùng |
|---|---|---|
| F01 | Đúng chủ đề dịch toàn văn, nhưng khẳng định `full_translation` có trong analysis result/`SCR-DOC-003`. | `PARTIALLY_FIXED`: dịch theo yêu cầu ở `MOD-AI-001` qua `API-DOC-005`; chất lượng/giới hạn dài chưa thử. [B1](../round-01/B1_REMEDIATION_REPORT.md), [AI](../../sekkeisho/KRL-AI-001-ai-contract.md). |
| F02 | Đúng vấn đề Screen ID cũ, sai ID thay thế `SCR-DOC-003/004`. | `FIXED` trong Markdown bằng `SCR-AI-001` và `MOD-AI-001`. [B1](../round-01/B1_REMEDIATION_REPORT.md). |
| F03 | FCM/09:00 có thật, nhưng push đúng hạn/quá hạn và profile token là sai. | `FIXED` ở mức thiết kế cho 3/1 ngày; native/FCM chưa chạy. [B5](../round-01/B5_REMEDIATION_REPORT.md). |
| F04 | Đúng là E1 chưa chạy; Laplacian `100` và luminance `40–220` được trình bày như thông số đề xuất có sẵn. | `NEEDS_EXPERIMENT`: [protocol B2](../round-01/B2_IMAGE_QUALITY_SPIKE.md) coi các giá trị đó là giả thuyết audit, chưa chọn thuật toán/ngưỡng, chưa có ảnh gắn nhãn/thiết bị. |
| F05 | 10 code `gas/water/...` là bộ khác với taxonomy MVP. | `FIXED` ở mức thiết kế với **7** code `administrative/insurance/tax/housing/utility/school/unknown`. [Baseline B3](../../2026-10-28_kuralife-design-baseline.md), [B3](../round-01/B3_REMEDIATION_REPORT.md). |
| F06 | Bị đổi thành URL TTL. | Vấn đề gốc là language code `ja_simple`; `FIXED` ở mức contract B1. [R1 finding](../round-01/FINDINGS.md), [B1](../round-01/B1_REMEDIATION_REPORT.md). |
| F07 | Đúng là thiếu CloudFormation, nhưng thông số `t3.small`, 2 public subnets, Docker, PHP 8.2 và INF v0.3 không có trong nguồn. | `PARTIALLY_FIXED`: [INF](../../sekkeisho/KRL-INF-001-infrastructure-design.md) v0.1 chỉ chốt topology **một EC2**; Region code/VPC/domain/runtime/backup còn `TBD`. [B6](../round-01/B6_REMEDIATION_REPORT.md). |
| F08 | Gán sai version, 5 diagram ID/nội dung và khẳng định render đã PASS. | `PARTIALLY_FIXED`: SQ v0.1 Draft, 5 sơ đồ khác; render `NOT RUN`. [B7](../round-01/B7_REMEDIATION_REPORT.md). |
| F09 | Khẳng định FL v0.5 có 35 chức năng và AC đã hoàn tất. | [FL](../../sekkeisho/KRL-FL-001-function-list.md) v0.4 có **16 FR** và **90 AC dạng `PROPOSED`**; địa điểm lưu AC đã duyệt, nội dung chưa duyệt từng mục. `PARTIALLY_FIXED`. [B3](../round-01/B3_REMEDIATION_REPORT.md). |
| F10 | Bị đổi thành language code. | Vấn đề gốc là Wareki; `FIXED` ở mức contract cho ngày Reiwa đầy đủ, không tự mở rộng sang Heisei/Showa. [B3](../round-01/B3_REMEDIATION_REPORT.md), [AI](../../sekkeisho/KRL-AI-001-ai-contract.md). |
| F11 | Bị đổi thành Wareki. | Vấn đề gốc là URL xem invoice image; `FIXED` ở mức thiết kế với TTL **5 phút** theo Image ID. [B4](../round-01/B4_REMEDIATION_REPORT.md). |
| F12 | Bị đổi thành optimistic locking. | Vấn đề gốc là điều hướng sau Candidate: 0 ToDo lưu → Home; ≥1 → ToDo list. `FIXED` ở mức thiết kế. [B3](../round-01/B3_REMEDIATION_REPORT.md). |
| F13 | Bị đổi thành PII masking. | Vấn đề gốc là sửa/xóa Payment record độc lập sau khi ToDo bị xóa. `FIXED` ở mức thiết kế. [B4](../round-01/B4_REMEDIATION_REPORT.md). |
| F14 | Bị đổi thành phạm vi Next.js. | Vấn đề gốc là WBS chỉ có link Notion. D10 xác nhận chưa cần offline WBS; đóng đề nghị sửa hiện tại, giữ link. [B7](../round-01/B7_REMEDIATION_REPORT.md). |
| NEW-01 | Bị đổi thành Mock Gemini. | Vấn đề gốc là `display_name` tùy chọn; `FIXED` ở mức thiết kế. [B3](../round-01/B3_REMEDIATION_REPORT.md). |
| NEW-02 | Bị đổi thành ERD. | Vấn đề gốc là Analysis Session `queued/analyzing/result`; `FIXED` ở mức Markdown. [B1](../round-01/B1_REMEDIATION_REPORT.md). |
| NEW-03 | Bị đổi thành deep link. | Vấn đề gốc là Provider `due_date` → API/DB `due_at`; `FIXED` ở mức Markdown. [B1](../round-01/B1_REMEDIATION_REPORT.md). |
| NEW-04 | Bị đổi thành API rate limit. | Vấn đề gốc là server purge transient khi app bị kill. `PARTIALLY_FIXED`: contract/job có, thực thi và xóa vật lý trong outage chưa kiểm chứng. [B6](../round-01/B6_REMEDIATION_REPORT.md). |

## 3. Hai gap mà Round 2 nêu thêm

| ID | Xác minh | Hành động an toàn |
|---|---|---|
| REGRESSION-01 — PDF | **Có cơ sở, chưa kiểm nội dung từng PDF**. `sekkeisho/pdf/` chưa có PDF cho SQ/INF; nhiều PDF có thời điểm ghi trước các MD được chỉnh B1–B7. Round 2 không chứng minh mọi PDF chỉ ở v0.1/v0.2. | Sau khi nội dung Markdown và render SQ được duyệt, xuất vào staging, QA từng PDF rồi mới thay bản nộp. Không xuất hàng loạt từ một báo cáo sai. |
| REGRESSION-02 — hai Screen List | **VALID là rủi ro nhầm phiên bản**: cả `KRL-SF-001-screen-list.md` v0.1 và `KRL-SF-001-screen-list-v0.2.md` v0.5 cùng tồn tại. Tên `v0.2` là tên lịch sử, không phải version frontmatter. | Chọn một canonical path, kiểm toàn bộ relative links/PDF trước khi di chuyển hoặc đổi tên. Không làm theo lệnh rename thẳng của Round 2 vì các báo cáo/tài liệu đang dẫn tới path `v0.2`. |

## 4. Implementation gate sau đối chiếu

1. **Không triển khai theo schema, API, Screen ID hoặc lịch push trong Round 2.** Chúng trái quyết định nhóm và 設計書 hiện hành; đặc biệt 10 category, `/documents/analyze`, `SCR-DOC-003/004`, URL 24 giờ, push quá hạn sẽ gây sai nghiệp vụ và dữ liệu.
2. **F04/E1** còn `BLOCKED` cho thuật toán image quality. Chuẩn bị dữ liệu gắn nhãn và thiết bị; không lấy các ngưỡng trong audit làm giá trị chốt.
3. **F07/NEW-04** còn gate triển khai hạ tầng và kiểm chứng purge. **F08** còn render/QA; **F01** còn thử tính khả thi dịch toàn văn. Đây là các giới hạn khác nhau, không nên gộp thành `11/12 ready`.
4. Yêu cầu auditor **tái kiểm tra bằng snapshot hiện tại**, giữ đúng định nghĩa ID Round 1 và các phiên bản frontmatter, dẫn chứng đường dẫn/heading/đoạn thực có, tách `design specified`, `runtime tested`, `decision approved`, rồi tính lại điểm. Điểm mới chỉ có ý nghĩa sau khi bằng chứng được sửa.

## 5. Kiểm tra tài liệu này

- Chỉ thêm file xác minh này; không sửa audit gốc, baseline, 設計書, 企画書, PDF hoặc template.
- Các link tương đối và bảng Markdown cần được kiểm tra trước khi dùng báo cáo làm nguồn review.

## 6. Tái kiểm bản sửa v2.1

**Kết quả:** bản sửa đã khôi phục đúng chủ đề của 18 Finding ID, phiên bản chính của API/TD/INF/SQ, bộ 7 category, TTL ảnh hóa đơn 5 phút và lịch push 3/1 ngày. Điểm **87.90** cộng đúng từ 9 điểm thành phần. Đây là tiến bộ rõ so với bản đầu, nhưng **chưa thể chấp nhận báo cáo v2.1 làm implementation gate** vì còn lỗi contract ngày hạn và vài khẳng định chưa được nguồn xác nhận. Không sửa ba báo cáo audit hoặc 設計書 trong lượt tái kiểm này.

| Mức | Vị trí bản sửa | Kết quả đối chiếu / việc cần sửa |
|---|---|---|
| **P0 — sai contract dữ liệu** | [`FINDINGS_STATUS.md`](FINDINGS_STATUS.md) `NEW-03`; [`FULL_REAUDIT_REPORT.md`](FULL_REAUDIT_REPORT.md) §2.4 | Báo cáo nói Adapter biến `due_date` thành `due_at: YYYY-MM-DD 23:59:59` JST rồi lưu `timestamptz` UTC. [AI Contract](../../sekkeisho/KRL-AI-001-ai-contract.md) §6.5 nói map ngày **1:1, không thêm giờ/timezone**; [API](../../sekkeisho/KRL-API-001-api-design.md) `API-DOC-002` và [TD](../../sekkeisho/KRL-TD-001-table-definition.md) `analysis_candidates/todos/payment_records.due_at` dùng `date nullable`. `23:59:59` trong API là **FCM retention cuối ngày**, không phải hạn ToDo. Sửa cả hai báo cáo; không sửa nguồn thiết kế theo câu sai này. |
| **P1 — E1 bị tự chốt tiêu chí** | [`README.md`](README.md) §5; [`FULL_REAUDIT_REPORT.md`](FULL_REAUDIT_REPORT.md) §6 | Bộ **50 ảnh**, thiết bị **Android + iPhone 11**, `<300 ms`, false reject `<5%`, false accept `<10%`, điều kiện `<40 Lux` đang được trình bày là **bắt buộc để mở khóa**. [Protocol B2](../round-01/B2_IMAGE_QUALITY_SPIKE.md) §3–4 nói rõ **số mẫu tối thiểu/tỉ lệ lớp và ngưỡng chấp nhận số học chưa được nhóm chốt**; E1 `NOT_RUN`. Có thể giữ các số này ở nhãn `PROPOSED` nếu nhóm muốn bàn, không coi là `CONFIRMED` hoặc PASS gate. |
| **P1 — công nghệ hạ tầng bị tự chốt** | [`FINDINGS_STATUS.md`](FINDINGS_STATUS.md) F07; [`FULL_REAUDIT_REPORT.md`](FULL_REAUDIT_REPORT.md) F07 | Cả hai ghi **Nginx Reverse Proxy** như một phần topology đã xác nhận. [INF](../../sekkeisho/KRL-INF-001-infrastructure-design.md) §2–3 chỉ chốt **TLS reverse proxy trên một EC2**; sản phẩm proxy còn `TBD`, Nginx chỉ là đề xuất audit ở §6. D5 về **một EC2 đã được duyệt**; bước tiếp theo là chốt tham số còn `TBD`, không phải duyệt lại topology. |
| **P1 — sơ đồ bị gán sai nội dung** | [`FINDINGS_STATUS.md`](FINDINGS_STATUS.md) F08; [`FULL_REAUDIT_REPORT.md`](FULL_REAUDIT_REPORT.md) F08 | [SQ](../../sekkeisho/KRL-SQ-001-sequence-diagram.md) §4: `SQ-ANL-003` là **App Kill → Server Purge**, không phải on-demand translation. `SQ-ANL-002` chứa retry và nhánh translation; `SQ-PAY-001` là lưu ToDo + image upload partial failure, chỉ *nhắc* tới view URL trong chú giải. Giữ `PARTIALLY_FIXED`/render `NOT RUN`, sửa mô tả sơ đồ. |
| **P2 — source inventory sai** | [`FULL_REAUDIT_REPORT.md`](FULL_REAUDIT_REPORT.md) §1.2; [`README.md`](README.md) điểm Testability | Link `KRL-SF-002-screen-specs.md` **không tồn tại**; đúng là [`KRL-SF-002-screen-flow.md`](../../sekkeisho/KRL-SF-002-screen-flow.md) v0.8. `KRL-DATA-001` hiện v0.7, `KRL-TS-001` v0.8, không phải v0.4/v0.3. Kiểm link và đọc frontmatter trước khi dẫn nguồn. |
| **P2 — tổng trạng thái tự mâu thuẫn** | [`README.md`](README.md) §4; [`FINDINGS_STATUS.md`](FINDINGS_STATUS.md) §4 | Nhãn `FIXED: 10` nhưng liệt kê **11 ID**: F02/F03/F05/F06/F10/F11/F12/F13 + NEW-01/02/03. Tổng theo nhãn là 19, trong khi bảng có 20. Sửa thành **11** nếu giữ trạng thái từng dòng; khi ấy 11+5+1+1+2=20. Điểm 87.90 tự cộng đúng nhưng chưa có phương pháp đủ để xác nhận điểm thành phần là phép đo độc lập. |
| **P2 — suy diễn quyết định WBS** | [`FINDINGS_STATUS.md`](FINDINGS_STATUS.md) F14; [`FULL_REAUDIT_REPORT.md`](FULL_REAUDIT_REPORT.md) F14 | D10 của người dùng là **“Chưa cần; giữ liên kết hiện tại”**. [Baseline](../../2026-10-28_kuralife-design-baseline.md) không xác nhận **nhà trường đã miễn yêu cầu WBS offline** hoặc **nhóm đã họp**. Giữ trạng thái đóng theo quyết định hiện tại nhưng bỏ các lý do không có bằng chứng. |
| **P2 — PDF được kết luận quá mức** | [`FINDINGS_STATUS.md`](FINDINGS_STATUS.md) REGRESSION-01; [`FULL_REAUDIT_REPORT.md`](FULL_REAUDIT_REPORT.md) §3.1 | Gap PDF là có cơ sở: SQ/INF chưa có PDF, nhiều PDF cũ hơn Markdown. Nhưng chưa đọc/so sánh **từng PDF**, nên không thể nói **mọi file** chỉ từ MD v0.1/v0.2 hoặc đều thiếu B1–B7. Giữ status `NEEDS_VERIFICATION` cho phạm vi từng PDF; quy trình staging + QA trước publish là đúng. |

**Gate tạm thời:** Có thể tiếp tục thiết kế hoặc viết mã cục bộ cho module độc lập theo **baseline và 設計書**, không lấy các câu sai của v2.1 làm schema hay acceptance. F04/E1, F07/CloudFormation, F08/render, F01/translation feasibility và NEW-04/runtime purge vẫn mở ở mức đã ghi trong báo cáo B1–B7. Điểm 87.90 là phép cộng đúng của rubric do auditor chọn, **không chứng minh readiness bằng thực nghiệm**.
