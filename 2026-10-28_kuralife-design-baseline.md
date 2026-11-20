---
date: 2026-10-28
category: analysis
tags: [kuralife, sekkei, design-documents, react-native, laravel, supabase, postgresql, aws, cloudformation, ec2]
last_updated: 2026-11-20
confidence: high
related_skills: [knowledge-capture.md, spreadsheets/SKILL.md, presentations/SKILL.md]
---

# KuraLife: các quyết định đã chốt và những điều cần quyết định theo từng 設計書

## Tóm tắt

File này là nguồn tham chiếu chính trong quá trình làm các 設計書 của KuraLife. File ghi lại các quyết định đã được 企画書 hoặc nhóm xác nhận, chia các vấn đề chưa chốt theo đúng 設計書 cần dùng chúng, và quy định thời điểm Codex phải nhắc lại các vấn đề đó.

File này không thay thế 企画書 chính thức và tự nó không có nghĩa là nhóm đã cho phép bắt đầu code. 企画書 vẫn là nguồn chính cho phạm vi sản phẩm; file này ghi lại lựa chọn kỹ thuật đã chốt và cách làm tài liệu nhất quán.

## Nhãn trạng thái

- `CONFIRMED`: đã được 企画書 hoặc quyết định rõ ràng của nhóm xác nhận.
- `PROPOSED`: đề xuất thiết kế, vẫn cần nhóm xác nhận.
- `TBD`: chưa quyết định. Không được tự coi là đã được duyệt.
- `OUT OF SCOPE`: không thuộc MVP hiện tại.

## Thứ tự ưu tiên nguồn

1. 企画書 KuraLife chính thức.
2. Template 設計書 và yêu cầu nộp bài của trường.
3. Các quyết định rõ ràng được ghi trong file này hoặc trong decision record đã duyệt.
4. Các đề xuất thiết kế phát sinh trong quá trình làm 設計書.

Nếu các nguồn mâu thuẫn, phải ghi nhận mâu thuẫn và đánh dấu `TBD`. Không được âm thầm chọn một phương án.

## Nền tảng dự án đã chốt

### Phạm vi sản phẩm

- `CONFIRMED`: KuraLife là ứng dụng smartphone dành cho người nước ngoài sống tại Nhật Bản.
- `CONFIRMED`: Frontend chính là React Native.
- `CONFIRMED`: Next.js Web chỉ là phần mở rộng nếu còn thời gian sau MVP smartphone.
- `CONFIRMED`: Loại giấy tờ chính dùng để thiết kế và kiểm thử là giấy báo/giấy thông báo đóng bảo hiểm y tế quốc dân do shiyakusho phát hành. Tên chính xác của mẫu giấy cụ thể vẫn cần ghi lại khi nhóm có bản mẫu thực tế.
- `CONFIRMED`: Giấy tờ đầu vào là tiếng Nhật; kết quả giải thích/dịch cần hỗ trợ tiếng Việt, Myanmar, Nepal, Indonesia và Campuchia.
- `CONFIRMED`: MVP hỗ trợ giấy tờ nhiều trang và phải giữ đúng thứ tự các trang trước khi gửi AI.
- `CONFIRMED`: Các nhóm phân loại `行政`, `保険`, `税金` được tách riêng.
- `CONFIRMED`: Người dùng chọn ngôn ngữ trước khi gửi ảnh đến AI; sau phân tích có phần giải thích theo ngôn ngữ đó và có thể mở popup xem bản dịch hoàn chỉnh.
- `CONFIRMED`: Notification được tính theo timezone của server Nhật Bản, nhắc trước hạn 3 ngày và 1 ngày.
- `CONFIRMED`: Một tháng có thể có nhiều payment record cùng một loại khoản phí.
- `CONFIRMED`: MVP gồm chụp giấy tờ, kiểm tra chất lượng ảnh, AI phân tích và giải thích, phân loại giấy tờ, đánh giá mức độ quan trọng, giải thích bằng tiếng Nhật đơn giản hoặc ngôn ngữ được chọn, trích xuất ToDo/hạn/số tiền, cho người dùng kiểm tra và sửa, lưu từng ToDo được chọn, quản lý tiến độ ToDo, thông báo deadline, dashboard, lưu ảnh hóa đơn tùy chọn và quản lý lịch sử thanh toán theo tháng.
- `CONFIRMED`: Một giấy tờ có thể tạo ra nhiều ToDo. Người dùng phải chọn và lưu từng ToDo riêng.
- `CONFIRMED`: Mặc định không lưu kết quả AI và toàn bộ giấy tờ gốc.
- `CONFIRMED`: Mặc định chỉ lưu lâu dài thông tin ToDo do người dùng xác nhận.
- `CONFIRMED`: Chỉ lưu ảnh hóa đơn khi người dùng chủ động chọn lưu.
- `CONFIRMED`: Lịch sử hoàn thành và lịch sử thanh toán được lưu theo thiết kế dữ liệu đã duyệt.
- `CONFIRMED`: Người dùng đánh dấu một task thanh toán hoàn thành không có nghĩa là ngân hàng hoặc đơn vị thu tiền đã xác nhận.

### Quyết định công nghệ

- `CONFIRMED`: Frontend mobile: React Native.
- `CONFIRMED`: Backend: Laravel.
- `CONFIRMED`: Database: PostgreSQL do Supabase cung cấp.
- `CONFIRMED`: Backend được deploy trên AWS EC2.
- `CONFIRMED`: Hạ tầng AWS được triển khai bằng CloudFormation.
- `CONFIRMED`: Có chức năng đăng nhập và đăng ký người dùng.
- `CONFIRMED`: Người dùng có thể yêu cầu xóa tài khoản.
- `TBD`: Chi tiết dữ liệu nào bị xóa ngay, dữ liệu nào được giữ tạm trong log/backup và thời điểm xóa hoàn toàn.
- `TBD`: Package authentication của Laravel và cách dùng token/session.
- `DESIGN DECISION`: AI provider ban đầu là Gemini API; MVP dùng model stable `gemini-3.8-flash`, giữ `GEMINI_MODEL_ID` ở Backend để có thể đổi model.
- `TBD`: Nơi lưu ảnh hóa đơn do người dùng chọn lưu.
- `TBD`: Queue, scheduler, cache, monitoring, backup và quản lý secret.

### Ngữ nghĩa dữ liệu phải được giữ rõ

Dữ liệu thanh toán phải phân biệt các trường sau khi có liên quan:

- Tháng phát sinh khoản phí: `billing_month`.
- Ngày phát hành hóa đơn: `issued_at`.
- Hạn thanh toán: `due_at`.
- Ngày người dùng đánh dấu đã thanh toán: `paid_at`.
- Trạng thái thanh toán: `unpaid`, `paid_by_user` hoặc `unconfirmed`.

Ứng dụng không được suy luận rằng `paid_by_user` là xác nhận thanh toán từ ngân hàng.

## Quy tắc đặt mã tài liệu

Mã tài liệu dùng cấu trúc sau:

```text
KRL-[DOCUMENT_TYPE]-[NUMBER]
```

Ví dụ:

```text
KRL-FL-001    Function list
KRL-BF-001    Business flow
KRL-SF-001    Screen flow
KRL-BS-001    Basic design
KRL-TD-001    Table definition
KRL-API-001   API/interface design
KRL-AI-001    AI contract
KRL-TS-001    Test specification
KRL-ADR-001   Architecture or technical decision record
```

Các mã dùng để truy vết cũng phải đơn giản:

```text
FR-001    Functional requirement
US-001    User story or use case
AC-001    Acceptance criterion
SCR-001   Screen
API-001   API
TBL-001   Table or logical entity
TC-001    Test case
```

Hướng truy vết bắt buộc là:

```text
Requirement -> User Flow -> Screen -> API -> Data -> Test Case
```

Mỗi `FR-xxx` phải có mã duy nhất và trạng thái. Yêu cầu `TBD` phải được giữ rõ cho đến khi nhóm xác nhận.

## Quy tắc tham khảo template của trường

Template Excel của trường chỉ dùng để kiểm tra những nhóm thông tin cần có. Không bắt buộc phải giữ nguyên dạng Excel, sheet, ô gộp, công thức hoặc bố cục mẫu. Tài liệu làm việc chính của KuraLife có thể dùng Markdown để dễ rà soát và chỉnh sửa; nếu cần nộp theo định dạng khác thì sẽ chuyển đổi ở giai đoạn cuối.

Mapping tham khảo:

Các file trong `sekkeisho/pdf/` chỉ là bản xuất để nộp hoặc in. Không dùng PDF làm nguồn chính khi tiếp tục thiết kế; nguồn chính vẫn là các file Markdown trong `sekkeisho/` và `drafts/`.

| Nhu cầu thiết kế | Template tham khảo | Quy tắc |
|---|---|---|
| Yêu cầu chức năng | `school_templates/機能一覧テンプレート2(サンプル).xlsx` hoặc `機能一覧表テンプレート(サンプル).xlsx` | Tham khảo các cột và mức thông tin cần có; không bắt buộc dùng Excel. |
| Luồng nghiệp vụ | `school_templates/業務フローテンプレート(サンプル).xlsx` | Dùng cho quy trình nghiệp vụ từ đầu đến cuối. |
| Luồng màn hình | `school_templates/画面フローテンプレート(サンプル).xlsx` | Dùng cho chuyển màn hình và nhánh lỗi. |
| Bố cục màn hình | `school_templates/画面レイアウトテンプレート(サンプル).xlsx` | Dùng cho bố cục trực quan của từng màn hình. |
| Thiết kế cơ bản | `school_templates/基本設計書テンプレート(サンプル).xlsx` | Dùng làm workbook thiết kế màn hình/chức năng chính. |
| API | `school_templates/07_API兼インターフェース設計書(WebAPI).xlsx` | Dùng cho danh sách API và tham số vào/ra. |
| Database | `school_templates/テーブル定義書テンプレート.xlsx` | Chỉ dùng sau khi logical data model được duyệt. |
| Sequence | `school_templates/シーケンス図テンプレート(サンプル).xlsx` | Dùng cho flow chụp ảnh đến ToDo và các flow ngoại lệ quan trọng. |
| Test | `school_templates/テスト仕様書テンプレート(サンプル).xlsx` | Dùng cho test chức năng và test ngoại lệ. |
| Kế hoạch dự án | `school_templates/WBSテンプレート(サンプル).xlsx` | Dùng cho WBS, người phụ trách và lịch. |

Workbook `03_基本設計書(Android) 1.xlsx` chỉ dùng để tham khảo cấu trúc. Nó chứa tên màn hình và nội dung mẫu của một ứng dụng khác, nên không được copy thành yêu cầu KuraLife.

## Phân chia tài liệu theo phase và 設計書

### Phase 0 - Kiểm tra nguồn và template

Tài liệu chính:

- `KRL-INV-001`: template inventory and mapping.
- `KRL-ADR-001`: decision log.

Các quyết định cần hỏi ở phase này:

- `TBD`: Trường yêu cầu dùng template `機能一覧` nào trong hai file gần giống nhau.
- `TBD`: Những tài liệu nào là bắt buộc khi nộp bài.
- `TBD`: PDF 企画書 hiện tại đã đủ chưa, hay phải nộp thêm bản editable theo template trường.

Không bắt đầu điền nội dung vào các sheet thiết kế trước khi biết bộ template được chọn.

### Phase 1 - Requirements và thiết kế chức năng

Tài liệu chính:

- `KRL-FL-001`: function list.
- `KRL-REQ-001`: requirements, MVP boundary, acceptance criteria, and traceability.

Các quyết định cần hỏi ở phase này:

- `CONFIRMED`: Giấy báo/giấy thông báo đóng bảo hiểm y tế quốc dân do shiyakusho phát hành là loại giấy tờ chính để test MVP; tên mẫu chính xác vẫn là `TBD` cho đến khi có bản mẫu thực tế.
- `CONFIRMED`: Kết quả từ giấy tờ tiếng Nhật cần hỗ trợ tiếng Việt, Myanmar, Nepal, Indonesia và Campuchia.
- `CONFIRMED`: Vòng đời tài khoản có bao gồm thao tác người dùng xóa tài khoản; chi tiết xóa dữ liệu được chốt trong Phase 4.
- `TBD`: Định nghĩa chính xác của các mức độ quan trọng và ai được sửa.
- `TBD`: Acceptance criteria cho AI extraction, lưu ToDo, lịch sử thanh toán và notification.

Phase Requirements phải giữ rõ các mục sau ở ngoài MVP: Next.js Web, 対応漏れチェック, 関連書類チェック, Procedure Flow và AI Follow-up Detection.

### Phase 2 - Luồng nghiệp vụ và luồng màn hình

Tài liệu chính:

- `KRL-BF-001`: business flow.
- `KRL-SF-001`: screen flow.

Các quyết định cần hỏi ở phase này:

- `TBD`: Hành vi khi người dùng từ chối quyền camera.
- `TBD`: Hành vi với ảnh mờ, tối, nghiêng, phản sáng hoặc thiếu một phần.
- `CONFIRMED`: MVP có hỗ trợ giấy tờ nhiều trang; chi tiết thao tác thêm, xóa và sắp xếp trang được mô tả trong `KRL-BF-001` và `KRL-BS-001`.
- `TBD`: Hành vi khi người dùng đóng app trước khi lưu ToDo.
- `TBD`: Hành vi khi mất mạng hoặc AI timeout.
- `TBD`: Có cho retry một lần phân tích AI hay không và retry ảnh hưởng dữ liệu tạm thế nào.
- `TBD`: Flow chọn một số ToDo và từ chối các ToDo còn lại.
- `TBD`: Flow khi lưu ảnh hóa đơn bị lỗi.

Mỗi ngoại lệ phải có kết quả nhìn thấy được trên giao diện và một cách khôi phục an toàn.

### Phase 3 - Đặc tả màn hình và wireframe

Tài liệu chính:

- `KRL-BS-001`: basic design.
- `KRL-UL-001`: screen layout.

Các quyết định cần hỏi ở phase này:

- `TBD`: Danh sách màn hình cuối cùng và screen ID.
- `TBD`: Trạng thái empty, loading, error, retry và permission của từng màn hình.
- `CONFIRMED`: Ngôn ngữ hiển thị UI và ngôn ngữ giải thích AI là hai khái niệm/thiết lập khác nhau; vị trí cụ thể của thiết lập UI language vẫn là `TBD`.
- `CONFIRMED`: Cài đặt notification nằm trong màn hình Profile; kênh gửi và điều khiển chi tiết vẫn là `TBD`.
- `TBD`: Cách viết giá trị chưa xác định và mức độ không chắc chắn của AI.
- `TBD`: Quy tắc accessibility và localization cho đoạn dịch dài.

Các quyết định giao diện đã chốt cho bản nháp hiện tại:

- `CONFIRMED`: `SCR-DOC-001` (chụp giấy tờ) và `SCR-DOC-002` (xem lại/kiểm tra ảnh) là hai màn hình riêng trong cùng một navigation flow.
- `CONFIRMED`: Chi tiết ToDo hiển thị bằng modal trên màn hình danh sách, không tạo màn hình chi tiết độc lập ở MVP.
- `SUPERSEDED 2026-11-20`: Quyết định ban đầu đặt lịch sử thanh toán trong Dashboard. Home hiện chỉ hiển thị trạng thái tổng hợp tháng; vị trí của thao tác sửa/xóa Payment record cần được xử lý ở một batch UI riêng.

Mỗi màn hình phải liên kết với ít nhất một `FR-xxx` và một chuyển tiếp trong flow.

### Phase 4 - Logical data model và vòng đời dữ liệu

Tài liệu chính:

- `KRL-DATA-001`: logical entities, relationships, lifecycle, privacy, cache, logs, deletion, and access control.

Các quyết định cần hỏi ở phase này:

- `TBD`: Entity logic và quan hệ cuối cùng.
- `TBD`: Có cần reference tối thiểu của giấy tờ mà không lưu toàn bộ giấy tờ hay không.
- `TBD`: Thời gian tồn tại và thời điểm xóa ảnh camera, AI input, AI output, cache và log.
- `TBD`: Các trường AI đã được người dùng xác nhận có cần provenance hoặc source snippet hay không.
- `TBD`: Cascade khi xóa tài khoản.
- `TBD`: Quan hệ giữa phiên xử lý giấy tờ, nhiều ToDo, ảnh hóa đơn, payment record và task history.
- `TBD`: Identity của khoản phí lặp lại và quy tắc unique theo tháng.
- `TBD`: Ranh giới truy cập Supabase và thao tác nào được dùng service credential.

Không được tự thêm bảng lâu dài `documents`, `document_images` hoặc `ai_analysis_sessions` nếu chưa có lý do nghiệp vụ được ghi lại.

### Phase 5 - Kiến trúc hệ thống và quyết định công nghệ

Tài liệu chính:

- `KRL-ADR-001`: architecture and technical decisions.

Hướng kiến trúc đã chốt:

```text
React Native mobile app -> Laravel backend on AWS EC2 -> Supabase PostgreSQL
                                      |
                                      -> Gemini API (`gemini-3.8-flash`, Backend adapter)
                                      -> invoice-image storage [TBD]
```

Các quyết định hạ tầng cần hỏi ở phase này:

- `TBD`: Loại EC2, OS, PHP version, web server và process manager.
- `TBD`: Ranh giới stack và parameters của CloudFormation.
- `TBD`: Network, security group, TLS termination và outbound traffic được phép.
- `TBD`: Nơi lưu secret và cách rotation.
- `TBD`: Cách triển khai queue và scheduler cho notification và AI job.
- `TBD`: Object storage và signed URL cho ảnh hóa đơn.
- `TBD`: Logging, monitoring, backup, restore và rollback khi deploy.

### Phase 6 - Database vật lý, API, AI, notification và security

Tài liệu chính:

- `KRL-TD-001`: Định nghĩa bảng vật lý PostgreSQL.
- `KRL-API-001`: Laravel API/interface design.
- `KRL-AI-001`: AI contract.
- Relevant sections of `KRL-BS-001` and `KRL-DATA-001`: notification and security.

Các quyết định API cần hỏi ở phase này:

- `TBD`: Cơ chế authentication, thời gian sống token/session, refresh và vô hiệu hóa khi logout.
- `TBD`: Tên endpoint, format request/response, format error và status code.
- `TBD`: Giới hạn dung lượng/loại file upload và format cho giấy tờ nhiều trang.
- `TBD`: Idempotency và retry của AI analysis và lưu ToDo.
- `TBD`: Pagination và sorting cho ToDo và lịch sử thanh toán.

Các quyết định AI cần hỏi ở phase này:

- `TBD`: Provider, model, region, retention policy và điều khoản với ảnh gửi lên.
- `TBD`: Input schema và output JSON schema.
- `CONFIRMED`: Các giá trị phân loại nền tảng gồm `行政`, `保険`, `税金`; các nhóm bổ sung và trạng thái không xác định vẫn là `TBD`.
- `TBD`: Phân biệt fact trích xuất được với suy luận của AI.
- `TBD`: Cách biểu diễn ngày, số tiền và hành động chưa xác định.
- `TBD`: Validation trước khi hiển thị và xác nhận trước khi lưu lâu dài.
- `TBD`: Xử lý JSON sai cấu trúc, giấy tờ không hỗ trợ, confidence thấp, timeout và lỗi provider.

Các quyết định notification đã chốt và còn thiếu:

- `CONFIRMED`: Lịch nhắc được tính theo timezone của server Nhật Bản.
- `CONFIRMED`: Nhắc trước hạn 3 ngày và trước hạn 1 ngày.
- `CONFIRMED`: Nội dung theo dạng `Bạn có hạn <title của ToDo> vào <hạn chót>.`
- `TBD`: Kênh truyền notification cụ thể.
- `TBD`: Hành vi sau khi task đã quá hạn.

Thiết kế bảng vật lý phải phân biệt `billing_month`, `issued_at`, `due_at`, `paid_at` và payment state. Khi có thể, database constraint phải ngăn các tổ hợp dữ liệu không hợp lệ.

### Phase 7 - Test, đánh giá và deploy

Tài liệu chính:

- `KRL-TS-001`: test specification.
- `KRL-EVAL-001`: evaluation plan, either as a section in the test workbook or a small Markdown companion.
- `KRL-WBS-001`: final schedule and release tasks.

Các quyết định cần hỏi ở phase này:

- `TBD`: Bộ giấy tờ test và quy tắc anonymization.
- `TBD`: Chỉ số độ chính xác AI và ngưỡng chấp nhận.
- `TBD`: Ma trận test chất lượng ảnh.
- `TBD`: Cách so sánh usability với AI chat thông thường cộng với task management riêng.
- `TBD`: Thiết bị test và OS version được hỗ trợ.
- `TBD`: Môi trường deploy AWS và acceptance criteria khi release.
- `TBD`: Test restore backup và test xóa dữ liệu riêng tư.

## Nguyên tắc tạm thời cho các ngoại lệ trong MVP

Cho đến khi 設計書 liên quan có quyết định cụ thể, dùng các hành vi an toàn sau với trạng thái `PROPOSED`, không coi chúng là yêu cầu đã chốt:

- Từ chối quyền camera: giải thích vì sao cần quyền và cho phép thử lại; không tiếp tục gửi AI.
- Ảnh chất lượng thấp: hiển thị vấn đề phát hiện được và yêu cầu chụp lại; không tự động gửi ảnh.
- Không có ngày hoặc số tiền: hiển thị `unknown` hoặc `未確認`; tuyệt đối không tự tạo giá trị.
- AI trả sai cấu trúc: coi lần phân tích là thất bại, không lưu ToDo chưa xác nhận và cho phép retry.
- Người dùng sửa kết quả: chỉ lưu giá trị đã sửa sau khi người dùng xác nhận.
- Người dùng từ chối ToDo: không lưu ToDo đó.
- Nhiều ToDo: hiển thị từng đề xuất và cho phép chọn riêng từng mục.
- Network timeout: hiển thị retry và chỉ giữ lượng dữ liệu tạm tối thiểu cần cho retry.
- Đóng app trước khi lưu: xóa dữ liệu AI/ToDo chưa xác nhận, trừ khi có quyết định sau này cho phép khôi phục tạm.
- Hoàn thành thanh toán: chỉ ghi nhận xác nhận của người dùng; không gọi đó là xác nhận bên ngoài.

Các nguyên tắc này phải được xem xét trong `KRL-BF-001`, `KRL-SF-001` và `KRL-AI-001`.

## Phân công trong nhóm

| Thành viên | Trách nhiệm chính | Tài liệu chính |
|---|---|---|
| Thành viên 1 | Requirements, phạm vi, traceability, WBS | `KRL-FL`, `KRL-REQ`, `KRL-WBS` |
| Thành viên 2 | UX, business flow, screen flow, layout | `KRL-BF`, `KRL-SF`, `KRL-BS`, `KRL-UL` |
| Thành viên 3 | AI integration và chất lượng ảnh | `KRL-AI` và phần xử lý ảnh |
| Thành viên 4 | Laravel backend, API, EC2, CloudFormation | `KRL-API`, phần kiến trúc và deploy |
| Thành viên 5 | Logical/physical data và privacy | `KRL-DATA`, `KRL-TD` |
| Thành viên 6 | Test, evaluation, integration review | `KRL-TS`, `KRL-EVAL`, kiểm tra release |

Nhóm có sáu người nhưng 企画書 liệt kê bảy mảng liên quan. Tạm thời gộp xử lý ảnh vào vai trò AI và infrastructure vào backend/deployment, trừ khi nhóm quyết định khác.

## Quy tắc làm việc khi bắt đầu từng 設計書

Khi bắt đầu một task 設計書:

1. Đọc file baseline này.
2. Xác định phase và tài liệu đang làm.
3. Chỉ nhắc các mục `TBD` thuộc phase đó.
4. Không mở lại các quyết định không liên quan, trừ khi xuất hiện bằng chứng mâu thuẫn mới.
5. Khi nhóm chốt một nội dung mới, ghi vào file này kèm ngày và nguồn xác nhận.
6. Cập nhật liên kết traceability trước khi đánh dấu 設計書 hoàn thành.

Nhóm sẽ làm từng 設計書 một. Không cần giải quyết toàn bộ `TBD` ngay từ đầu.

## Tài liệu tham chiếu

- [企画書 one-sheet của Asia Unity](kikakusho/Asia%20Unity_%E3%83%AF%E3%83%B3%E3%82%B7%E3%83%BC%E3%83%88%E4%BC%81%E7%94%BB%E6%9B%B8.pdf)
- [企画書 chi tiết của KuraLife](kikakusho/KuraLife.pdf)
- [Các template của trường](school_templates/)
- [File trỏ đến WBS hiện có](ASIA_UNITY_WBS.txt)

## Lịch sử quyết định mới

### 2026-11-20 - Profile UI language và Usage Policy

- `CONFIRMED` (người dùng duyệt trong chat): Profile có setting đổi UI language; mặc định tự theo ngôn ngữ thiết bị và có thể chọn thủ công sáu ngôn ngữ đang có ở AI explanation selector: tiếng Nhật, Việt, Myanmar, Nepal, Indonesia và Khmer. UI tiếng Nhật dùng code `ja`; `ja_simple` chỉ thuộc AI explanation language.
- `CONFIRMED` (người dùng duyệt trong chat): UI language preference được lưu theo User trên Server; có thể quay lại chế độ tự theo thiết bị.
- `DESIGN DECISION`: `auto` là giá trị lưu khi theo thiết bị; chọn locale hỗ trợ đầu tiên theo thứ tự ưu tiên của thiết bị, fallback `ja` khi không có locale hỗ trợ. Tài khoản cũ đang mang default `ja` được chuyển sang `auto` vì app chưa có UI setting cho phép lựa chọn trước đây.
- `CONFIRMED` (người dùng duyệt trong chat): Profile có entry mở trang Usage Policy. Bản nội dung hiện làm Draft để User review, không tuyên bố là điều khoản đã có hiệu lực.
- `TBD`: Operator/legal entity, địa chỉ liên hệ, luật áp dụng, hiệu lực, xử lý dữ liệu/retention đầy đủ và giới hạn trách nhiệm cần được chốt trước khi bỏ Draft notice hoặc phát hành chính sách chính thức.

### 2026-10-28 - Quyết định cho `KRL-FL-001`

- `CONFIRMED`: Giấy tờ test chính là giấy báo/giấy thông báo đóng bảo hiểm y tế quốc dân do shiyakusho phát hành.
- `CONFIRMED`: Hỗ trợ giấy tờ nhiều trang.
- `CONFIRMED`: Tách riêng các nhóm `行政`, `保険`, `税金`.
- `CONFIRMED`: Task được xem là sắp đến hạn khi còn 3 ngày hoặc ít hơn trước deadline.
- `CONFIRMED`: Người dùng chọn ngôn ngữ trước khi gửi AI; sau phân tích có giải thích theo ngôn ngữ đó và popup bản dịch hoàn chỉnh.
- `CONFIRMED`: Server Nhật Bản là nguồn timezone cho lịch notification; nhắc trước 3 ngày và 1 ngày.
- `CONFIRMED`: Có thể có nhiều payment record cùng loại trong một tháng.
- `TBD`: Kênh truyền notification và hành vi sau khi task quá hạn.

### 2026-10-28 - Quyết định ban đầu cho `画面設計`

- `CONFIRMED`: Ngôn ngữ UI của ứng dụng tách biệt với ngôn ngữ giải thích được chọn trước khi gửi AI.
- `CONFIRMED`: `SCR-DOC-001` và `SCR-DOC-002` là hai màn hình riêng nhưng dùng chung navigation flow.
- `CONFIRMED`: Chi tiết ToDo dùng popup/modal.
- `SUPERSEDED 2026-11-20`: Lịch sử thanh toán nằm trong Dashboard. Quyết định Home UX chuyển Payment history khỏi Home; tại thời điểm đó Bills có history view và vị trí CRUD còn mở. Bills UX decision cùng ngày bên dưới chốt chỉ thêm Delete history, không thêm Edit record.
- `CONFIRMED`: Cài đặt notification nằm trong Profile.
- `CONFIRMED`: `SCR-AI-001` là trang mở rộng trong cùng flow của `SCR-DOC-002`, không có navigation entry độc lập.
- `CONFIRMED`: Chọn ngôn ngữ AI là khu vực inline ngay trước nút gửi trên `SCR-DOC-002`, không tạo Modal riêng.
- `SUPERSEDED 2026-11-20`: Ảnh hóa đơn từng được đặt inline trong khu vực payment của Dashboard. Home không còn Payment detail; quyết định hiện tại chưa chỉ định vị trí ảnh thay thế.
- `DESIGN DECISION B1` (duyệt 2026-10-30): Popup bản dịch đầy đủ dùng mã `MOD-AI-001`, phù hợp `画面一覧` v0.2 và `KRL-UL-001`.

### 2026-10-30 - Quyết định review cho `KRL-SF-002`

- `CONFIRMED`: Flow document dùng mã `KRL-SF-002`, tách riêng với `KRL-SF-001` của `画面一覧`.
- `CONFIRMED`: Khi rời `SCR-AI-001` trước khi lưu, phải hiển thị `保存せずに戻りますか`; Cancel giữ nguyên flow, Confirm xóa dữ liệu chưa lưu.
- `DESIGN DECISION v0.2`: Khi AI lỗi lần thứ hai, giữ ảnh trong memory của flow để quay lại Review; không Retry lần thứ ba với cùng batch. Xóa khi Cancel, đóng app, Session hết hạn hoặc App ở Background quá 5 phút.
- `CONFIRMED`: Notification Permission được yêu cầu sau lần lưu ToDo đầu tiên và không được block flow chính.
- `SUPERSEDED 2026-11-20`: Nhiều Payment record cùng tháng từng được Expand/Collapse trong Dashboard. Bills có Payment history; Home chỉ dùng aggregate summary.
- `CONFIRMED`: Invoice image save Error chỉ Retry từ `MOD-TODO-001`, không Retry độc lập từ Dashboard.
- `DESIGN DECISION v0.2`: Sau khi lưu một phần Candidate, user ở lại `SCR-AI-001`; chỉ quay về `SCR-DOC-002` khi user chủ động xem hoặc chụp lại ảnh. Nếu ảnh thay đổi, AI result cũ trở thành stale và phải phân tích lại.

### 2026-10-30 - Remediation Batch B1 (người dùng duyệt kế hoạch trong chat)

- `DESIGN DECISION B1`: Bản dịch toàn văn được yêu cầu khi mở `MOD-AI-001` qua `API-DOC-005` trên cùng Analysis Session. Plan ưu tiên gộp cùng lần phân tích nếu có số liệu phù hợp; hiện chưa có số liệu payload/chi phí/TTL nên dùng nhánh on-demand đã nêu trong plan. Đây là thiết kế của tính năng `FR-AI-004` đã có, không phải chức năng MVP mới.
- `DESIGN DECISION B1`: `explanation_language` dùng `ja_simple/vi/my/ne/id/km`; `ja_simple` là tiếng Nhật dễ hiểu, khác `document_language: ja` của nguyên văn. UI language vẫn là thiết lập tách biệt. Prompt phân tích cập nhật thành `kuralife-doc-v2` để ghi nhận instruction này.
- `DESIGN DECISION B1`: Analysis Session dùng `queued -> analyzing -> result` cho lần thành công; `error` có thể Retry một lần về `queued`; `cancelled/expired` là terminal. `completed` chỉ dùng cho ToDo, không dùng làm Session status.
- `DESIGN DECISION B1`: Provider field `due_date` được kiểm tra rồi chuyển sang internal/API/DB `due_at` dạng ngày hoặc `null`; không bổ sung giờ hay suy đoán ngày thiếu. Quy tắc chuyển 和暦 chi tiết vẫn thuộc F10/B3.
- `TBD` giữ nguyên cho B3: nhóm category bổ sung ngoài `行政/保険/税金` và `unknown` chưa được chốt thành bộ code cuối cùng. Không thay taxonomy trong B1.

### 2026-10-30 - Remediation Batch B3

- `CONFIRMED B3/F05` (người dùng duyệt trong chat): Taxonomy MVP gồm 7 code `administrative` (行政), `insurance` (保険), `tax` (税金), `housing` (住居・家賃), `utility` (公共料金), `school` (学校関係), `unknown` (分類不明). `KRL-DATA-001` §4.0 là nguồn định nghĩa code/label; AI/API/DB/UI/Test phải tham chiếu cùng danh sách. Thay đổi enum AI làm schema kết quả tăng từ `kuralife-ai-result-v1` lên v2; không thêm nhóm khác ngoài MVP.
- `CONFIRMED B3/F12` (người dùng duyệt trong chat): Khi người dùng kết thúc xử lý Candidate, nếu Session đã lưu thành công ít nhất một ToDo thì chuyển `SCR-TODO-001`; nếu chưa lưu ToDo nào thì về `SCR-HOME-001`. Candidate chưa lưu cần xác nhận trước khi bỏ; ToDo đã lưu không bị xóa khi rời flow.
- `CONFIRMED B3/NEW-01` (người dùng duyệt trong chat): `display_name` là trường tùy chọn ở đăng ký; có thể để trống/`NULL` trong Profile. Người dùng có thể cập nhật hoặc xóa tên hiển thị qua Profile mà không ảnh hưởng tài khoản và ToDo.
- `CONFIRMED B3/F09` (người dùng duyệt trong chat): `KRL-FL-001 機能一覧` là nơi sở hữu Acceptance Criteria và AC ID; `KRL-TS-001` dẫn chiếu các ID này. Nội dung 83 AC lấy từ draft vẫn là `PROPOSED` cho đến khi được nhóm duyệt từng tiêu chí; không coi việc chọn vị trí tài liệu là phê duyệt nội dung.
- `DESIGN DECISION B3/F10`: Với ngày hạn đầy đủ `令和N年M月D日`, dùng `元年=1`, năm Dương lịch `2018+N`, kiểm tra ngày có thật và từ `2019-05-01` trở đi. AI trả ISO nhưng Backend đối chiếu với cụm ngày nguyên văn; thiếu/mơ hồ/không hợp lệ thì `due_at=null` và Warning, không suy đoán giờ hoặc timezone. Các dạng viết tắt và niên hiệu khác chưa nằm trong quy tắc này. Prompt phân tích tăng lên `kuralife-doc-v3` cùng thay đổi taxonomy F05.

## Trạng thái

### 2026-10-30 - Remediation Batch B4

- `CONFIRMED B4/F13` (người dùng duyệt trong chat; vị trí thao tác Dashboard được SUPERSEDED 2026-11-20): Khi xóa ToDo, giữ các `PaymentRecord` và gỡ `todo_id`; record có thể được cập nhật/xóa riêng qua API, kể cả record không còn liên kết ToDo. Thao tác record không tự thay đổi hạn ToDo hay lịch thông báo. Xóa riêng record không xóa ToDo hoặc ảnh do ToDo sở hữu.
- `CONFIRMED B4/F11` (người dùng duyệt trong chat): Ảnh hóa đơn dùng URL có chữ ký TTL 5 phút để ưu tiên riêng tư. URL được cấp khi người dùng mở ảnh bằng Image ID qua `API-IMG-002`, sau khi kiểm owner; hết hạn thì cấp lại khi yêu cầu. Danh sách payment không chứa URL hoặc Storage key. URL đã cấp có thể còn hiệu lực đến hạn; không hứa thu hồi tức thì.
- `DESIGN DECISION B4` (vị trí Dashboard được SUPERSEDED 2026-11-20): Ảnh vẫn thuộc ToDo; `invoice_images.payment_record_id` là liên kết tùy chọn để xác định ảnh thuộc record nào. Các ảnh của ToDo đã xóa theo lifecycle hiện có; record vẫn giữ dữ liệu payment.

### 2026-10-30 - Remediation Batch B5

- `CONFIRMED B5/F03` (người dùng duyệt trong chat): MVP dùng Firebase Cloud Messaging (FCM) cho iOS/Android, tích hợp React Native qua `@react-native-firebase/app` và `@react-native-firebase/messaging` sau khi xác minh cấu hình native hiện có. iOS cần APNs. Backend gửi lúc 09:00 `Asia/Tokyo` vào ngày trước `due_at` 3 ngày và 1 ngày. Task quá hạn chỉ có cảnh báo trong app, không có push thêm.
- `CONFIRMED B5/F03` (người dùng duyệt trong chat): Lỗi gửi tạm thời thử lại tối đa 3 lần trong cùng ngày; token không hợp lệ thì ngừng gửi. Chỉ áp dụng với ToDo còn mở, có hạn rõ ràng và app/OS cho phép notification. Các quyết định sẵn có về Permission sau lần lưu ToDo đầu tiên, từ chối Permission không chặn ToDo, và nội dung nhắc tên ToDo + hạn vẫn giữ nguyên.
- `CONFIRMED B5/F03` (người dùng duyệt bổ sung trong chat): Cả hai mốc 3 ngày và 1 ngày được giữ cố định trong MVP. Profile chỉ bật/tắt notification toàn app; không có công tắc riêng cho từng mốc. Ý tưởng người dùng tùy chỉnh thời điểm trong 企画書 §6.7 để giai đoạn sau, không tự thêm chức năng vào MVP.
- `DESIGN DECISION B5`: `scheduled_at` lưu UTC tương ứng 09:00 JST; phản hồi FCM chỉ xác nhận provider đã nhận, không chứng minh thiết bị đã hiển thị. Retry chỉ cho lỗi bị từ chối rõ ràng và tạm thời; kết quả timeout không rõ thành công hay chưa không tự gửi lại để tránh bản trùng. Không gửi bù sau ngày nhắc.

### 2026-10-30 - Remediation Batch B6

- `CONFIRMED B6/D5` (người dùng duyệt trong chat): MVP dùng một EC2 chạy Laravel API, queue worker và scheduler; PostgreSQL và private Storage nằm tại Supabase. TLS kết thúc tại reverse proxy trên EC2; EC2 lấy secret qua AWS Systems Manager Parameter Store hoặc Secrets Manager. Đây là topology, chưa phải chốt loại instance, OS/PHP, queue driver, service quản lý secret cụ thể hay backup/restore.
- `DESIGN DECISION B6/NEW-04`: `analysis_sessions.expires_at` cố định ở thời điểm tạo + 5 phút. Server chặn truy cập/ghi dữ liệu transient khi hết hạn và chạy `JOB-ANL-PURGE-001` dù app bị kill; xóa object qua Storage API trước khi xóa metadata tham chiếu. Nếu Storage lỗi, giữ metadata tối thiểu để thử lại và cảnh báo. Mục tiêu xóa vật lý trong 5 phút cần kiểm thử thực tế; không tuyên bố đạt trong trường hợp hạ tầng lỗi.
- `TBD B6/F07`: EC2 instance/AMI/OS/PHP, reverse proxy và cấp chứng chỉ, queue/cache driver, process manager, Network/Security Group chi tiết, chọn SSM hay Secrets Manager, rotation, monitoring, backup/restore/RPO/RTO, rollback và CloudFormation parameters. Ghi cụ thể trong `KRL-INF-001` trước khi tạo template.
- `CONFIRMED B6/F07` (người dùng bổ sung trong chat): Dự kiến triển khai ở một AWS Region thuộc Hoa Kỳ. Mã Region cụ thể chưa được chọn. Domain dùng thử thời gian đầu sẽ được tìm sau; tên miền, quyền quản lý DNS và phương thức cấp/gia hạn chứng chỉ TLS vẫn `TBD`.

### 2026-11-20 - Home UX decision (Stage 8)

- `CONFIRMED` (người dùng): Home không hiển thị hai summary riêng `Overdue` và `Due soon`.
- `CONFIRMED` (người dùng): Mỗi ToDo trong Home preview hiển thị thêm chip mức độ quan trọng.
- `CONFIRMED` (người dùng): Home bỏ Payment history và Payment total; thay bằng một trạng thái tổng hợp cho biết Payment record trong tháng đã được User đánh dấu hoàn tất hết hay chưa. Trạng thái này phải nói rõ đây là ghi nhận của User, không phải xác nhận từ ngân hàng. Tháng không có record phải hiển thị riêng, không được suy ra là đã thanh toán hết.
- `CONFIRMED` (người dùng): Bills hiện có Payment history; yêu cầu mới chỉ bỏ history/total khỏi Home.

### 2026-11-20 - Bills UX decision (Stage 8)

- `CONFIRMED` (người dùng): Bills hiển thị progress của các payment plan đang áp dụng trong tháng hiện tại; không cộng tiến độ của các tháng khác trong monthly board.
- `CONFIRMED` (người dùng): Plan được thêm từ Header của Monthly board. Từng plan có thể sửa loại, cách thanh toán và thời hạn; xóa plan phải xác nhận và không xóa payment history.
- `CONFIRMED` (người dùng): Không cần nút edit cho payment record đã ghi nhận. Payment history đưa xuống cuối Bills; có thể xóa một record hoặc xóa toàn bộ history.
- `DESIGN DECISION` (Stage 8 UX batch): Dùng modal cho thêm/sửa plan để giữ nguyên board làm ngữ cảnh; dùng native confirmation cho xóa plan, xóa một history record và xóa toàn bộ history.
- `DESIGN DECISION` (Stage 8 UX batch): History chứa các record `paid_by_user`. Delete all chỉ xóa các record hoàn tất đó; payment plan và linked ToDo vẫn còn. Nếu record thuộc plan, xóa sẽ bỏ dấu hoàn tất của tháng tương ứng. Bulk delete báo số lượng đã xóa nếu gặp lỗi giữa chừng.

Baseline đang ở trạng thái Draft. Quyết định và ngày duyệt được ghi tại từng mục lịch sử phía trên. Phải cập nhật file này mỗi khi nhóm duyệt thay đổi về kiến trúc, phạm vi, dữ liệu, API, AI hoặc deploy.

### 2026-10-30 - Remediation Batch B7

- `CONFIRMED B7/D10` (người dùng duyệt trong chat): Chưa cần bản WBS offline trong repo; giữ liên kết Notion hiện tại tại `ASIA_UNITY_WBS.txt`. Không tạo `KRL-WBS-001` chỉ để đáp ứng action item của audit. Nếu yêu cầu nộp của trường thay đổi, kiểm nguồn WBS và quyết định lại trước khi xuất snapshot.
