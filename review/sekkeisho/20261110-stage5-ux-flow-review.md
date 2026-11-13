# KuraLife Stage 5 UX flow review — 20261110

- Task / branch / worktree: Stage 5 Android runtime UX review / `main` / `C:\Sites\kuralife`
- Trạng thái: `OPEN`
- Loại hồ sơ: UX correction review và contract gap record; chưa phải canonical design approval
- Handoff liên quan: `audit/handoffs/20261110-stage5-camera-mock-ai.md`
- Phạm vi: Camera capture, multi-page review, language selection, mock AI result, AI candidate ToDo confirmation, ToDo list UX
- Canonical Markdown: đã đối chiếu; không đọc hoặc regenerate PDF trong task này

## 1. Kết luận ngắn

Stage 5 đã chạy được end-to-end ở mức mock trên Android emulator, nhưng runtime review cho thấy flow hiện tại còn mang tính prototype và chưa khớp với ý định UX của sản phẩm: màn hình Review đang phân tán thao tác sang nhiều bước, có lỗi đếm trang, một số thao tác mô tả đúng nhưng chưa tạo ra thay đổi trực quan đúng kỳ vọng, và ToDo screen đang nhấn mạnh tạo mới hơn là quản lý danh sách hiện có.

Feedback của Product Owner được ghi nhận là yêu cầu điều chỉnh UX đáng kể cho Stage 5. Các thay đổi này chưa được áp dụng trong hồ sơ này. Những điểm ảnh hưởng đến product behavior, retention hoặc Payment/QR scope được giữ ở trạng thái `NEEDS_USER`/`TBD` cho đến khi được chốt trong canonical Markdown.

Product Owner sau đó đã xác nhận D1–D7 trong task `STAGE 5 CORE UX & FLOW REFINEMENT`. Vì vậy, các quyết định D1–D5 và D7 được phép canonicalize/implement trong phạm vi task đó; D6 Payment QR vẫn `DEFERRED / PENDING PRODUCT DECISION`.

## 2. Bằng chứng runtime độc lập

| Hạng mục | Bằng chứng | Kết quả |
|---|---|---|
| Android runtime | Pixel 8a API 36 emulator, Expo Go 58.0.5 | Đã chạy |
| Camera | Mở preview và cấp quyền camera qua nút Allow của KuraLife | Đã quan sát |
| Multi-page | Chụp 3 trang, xem danh sách và xóa trang | Đã quan sát |
| Review counter | Sau thao tác xóa/chuyển trang quan sát `Page 0 of 2` / `Page 0 of 1` | Lỗi UX xác nhận |
| Language/mock AI | Chọn tiếng Việt, chạy Empty và Success fixture | Đã chạy |
| Privacy boundary | Hiển thị mock/local boundary; không upload external provider | Đã quan sát |
| Candidate | Candidate ban đầu chưa chọn; chọn candidate mới mở vùng sửa và bật save | Đã quan sát |
| Camera permission wording | Nút Allow ở màn hình KuraLife mở permission prompt trực tiếp; mở Device Settings không phải đường chính | Đã làm rõ với Product Owner |

Không sử dụng PII thật. Runtime evidence trên chỉ chứng minh hành vi hiện tại; chưa chứng minh UX hiện tại đã đạt mục tiêu mới.

## 2.1 Resolution matrix sau Product Owner approval

| Finding | Resolution sau D1–D7 | Trạng thái implementation hồ sơ |
|---|---|---|
| F5-UX-001 | Page display number tách khỏi zero-based index; regression helper/test đã thêm. | `RESOLVED` — Android runtime refinement còn cần kiểm chứng |
| F5-UX-002 | Selection và reorder dùng ordered `pages[]`/stable page id; rail arrows chỉ navigation. | `RESOLVED` — Android runtime refinement còn cần kiểm chứng |
| F5-UX-003 | Bỏ Retake riêng; X delete trên thumbnail + Add page. | `RESOLVED` |
| F5-UX-004 | Add page mở child capture và trả về Review; Cancel giữ batch. | `RESOLVED` — Android runtime refinement còn cần kiểm chứng |
| F5-UX-005 | Language selection chuyển vào Review dưới Add page. | `RESOLVED` |
| F5-UX-006 | Review có Send AI Review và Cancel Capture; Cancel purge transient về Home. | `RESOLVED` — Android runtime refinement còn cần kiểm chứng |
| F5-UX-007 | Mock failure giữ batch/language, inline error tại Review, explicit Retry. | `RESOLVED` — Android runtime refinement còn cần kiểm chứng |
| F5-UX-008 | Explanation-first screen, original text collapsed accordion, Add to ToDo/Close. | `RESOLVED` — Android runtime refinement còn cần kiểm chứng |
| F5-UX-009 | Candidate Review tách riêng; final Save mới gọi ToDo API; draft in-memory. | `RESOLVED` — API retry/partial failure cần runtime evidence |
| F5-UX-010 | Mock có fixture single-action/multi-action/empty-action; cardinality theo action. | `RESOLVED` |
| F5-UX-011 | Payment QR không triển khai. | `DEFERRED` |
| F5-UX-012 | ToDo list-first, urgency ordering, quick complete/edit/delete, secondary Add. | `RESOLVED` — Android runtime refinement còn cần kiểm chứng |
| F5-UX-013 | First request dùng Allow prompt; Settings chỉ hiện khi `canAskAgain=false`. | `RESOLVED` — denied/permanently denied runtime còn cần kiểm chứng |

`RESOLVED` trong bảng này nghĩa là code/design alignment đã được thực hiện; không đồng nghĩa Android UX E2E đã PASS trước khi Slice F hoàn tất.

## 3. Source trace và trạng thái thiết kế

### 3.1 Đã được xác nhận trong thiết kế hiện hành

| Nguồn | Nội dung có liên quan |
|---|---|
| `sekkeisho/KRL-SF-002-screen-flow.md` v0.9 | Luồng chính gồm Home → Capture → Review → AI → ToDo save; capture nhiều trang và page order được giữ. |
| `sekkeisho/KRL-UL-001-screen-layout.md` | `SCR-DOC-001` có camera/page counter/captured pages; `SCR-DOC-002` có page list, preview, language và send; `SCR-AI-001` có explanation, candidate và finish. |
| `sekkeisho/KRL-AI-001-ai-contract.md` v0.7 | Page order được bảo toàn; UI language khác explanation language; candidate là transient; save là hành động riêng cho từng candidate. |
| `sekkeisho/KRL-SEC-001-privacy-security-design.md` v0.3 | Candidate chưa xác nhận không được auto-save; raw image/prompt/provider response không ghi log dài hạn. |
| `sekkeisho/KRL-TS-001-test-specification.md` | Có test cho 1–10 pages, add/delete/retake/reorder, language, candidate selection/edit/save và unsaved state. |
| `docs/IMPLEMENTATION_ROADMAP.md` | Stage 5 là Capture nhiều trang → Review → Mock analysis → candidate selection; chỉ lưu candidate qua user action. |

### 3.2 Chưa chốt đủ hoặc đang là đề xuất

- Layout cụ thể của carousel/rail, vị trí mũi tên, nút `X`, và cách hiển thị selected page.
- Review là một màn hình hợp nhất hay language là một màn hình riêng.
- Add page từ Review có phải mở child capture screen hay dùng navigation khác.
- Hành vi khi mock AI lỗi: giữ Review với inline error hay chuyển sang error result screen.
- Draft candidate lưu ở local memory, secure local storage hay server analysis session.
- Có cần một bước draft/final-save riêng sau khi candidate được chỉnh sửa hay save từng candidate là đủ.
- Chụp ảnh mã thanh toán/QR trong candidate payment flow chưa có contract Stage 5 hoàn chỉnh.
- Default sort/priority và treatment của nút thêm ToDo trên `SCR-TODO-001` chưa mô tả đủ chi tiết.
- Exact wording của camera permission primary action và fallback tới OS Settings.

## 4. Findings từ Product Owner và hướng giải quyết

### F5-UX-001 — Page counter bắt đầu từ 0

- **Hiện trạng:** Review hiển thị `Page 0 of 2` hoặc `Page 0 of 1` trong một số trạng thái runtime.
- **Ý kiến Product Owner:** Page đầu tiên phải là `Page 1 of 2`; không được lộ index nội bộ zero-based.
- **Root cause dự kiến:** Selected index nội bộ được render trực tiếp hoặc state selected bị reset sau delete/move nhưng không được normalize về page position hiển thị.
- **Hướng sửa:** Tách `selectedIndex` zero-based khỏi `displayPageNumber = selectedIndex + 1`; sau delete/move phải chọn một page hợp lệ và cập nhật counter cùng ảnh preview trong cùng một state transition.
- **Acceptance:** Với 1, 2 và 10 trang, counter luôn nằm trong `1..total`; sau delete page đang chọn, không có `Page 0`, không có page vượt total, ảnh preview và thumbnail active trùng nhau.
- **Trạng thái:** `OPEN` — lỗi có bằng chứng runtime; cần regression test.

### F5-UX-002 — Chuyển ảnh/reorder chưa tạo ra kết quả trực quan đúng

- **Hiện trạng:** Có thao tác đổi thứ tự/chuyển page, nhưng khi review ảnh thì ảnh thực tế không thể hiện rõ đã chuyển hoặc thứ tự dữ liệu chưa được cập nhật đúng.
- **Ý kiến Product Owner:** Người dùng cần thấy đúng ảnh đang chọn và thứ tự mới ngay trên dải ảnh; không chấp nhận nút thao tác chỉ đổi state nhưng không đổi ảnh/order thật.
- **Hướng sửa:** Dùng một nguồn state duy nhất cho `pages` và `selectedPageId`; thao tác reorder phải reorder array thực tế, giữ `page.id` ổn định, cập nhật selected page theo id và render lại thumbnail/preview từ array đã reorder.
- **Khuyến nghị UX:** Không dùng `Move up/Move down` làm control chính. Dải ảnh ngang nên có mũi tên trái/phải để cuộn, còn việc sắp xếp nên có gesture hoặc control rõ ràng nếu product vẫn cần reorder. Không tự đưa drag-and-drop vào nếu chưa cần vì dễ gây lỗi trên màn hình nhỏ.
- **Acceptance:** Sau mỗi reorder, thứ tự thumbnail, số page, ảnh preview và payload page order đều giống nhau; test 2–3 trang và test sau delete.
- **Trạng thái:** `OPEN` — cần xác minh implementation và sửa UI/state.

### F5-UX-003 — Bỏ Retake riêng; dùng delete rồi Add page

- **Hiện trạng:** Review có `Retake`, `Delete`, `Move up`, `Move down`, tạo nhiều nút và trùng ý nghĩa với việc xóa trang rồi chụp trang mới.
- **Ý kiến Product Owner:** Không cần Retake riêng. Xóa ảnh sai và bấm thêm ảnh là đủ; không hiển thị các control chuyển/xóa thừa khi chỉ có một trang.
- **Hướng sửa:** Bỏ `Retake` khỏi Review. Mỗi thumbnail có nút `X` để xóa. Bên dưới dải ảnh có `Add page`. Khi `total = 1`, vẫn cho xóa nếu flow cho phép nhưng không hiển thị nhóm nút điều hướng/reorder gây chật; trạng thái không ảnh phải có message/action rõ ràng.
- **Khuyến nghị:** Giữ confirm trước khi xóa nếu thao tác không thể undo. Không cần nút `Back to camera` trên Review; nút Back hệ thống có thể giữ vai trò quay lại/cancel theo flow, còn Add page là action rõ ràng.
- **Acceptance:** Không còn Retake trên Review; xóa một thumbnail chỉ xóa đúng trang đó; không làm mất các trang khác; Add page mở capture child screen.
- **Trạng thái:** `NEEDS_USER` — đây là thay đổi UX/product flow được yêu cầu, cần đồng bộ vào screen flow/layout và test spec trước khi xem là confirmed.

### F5-UX-004 — Add page phải mở màn hình chụp phụ

- **Hiện trạng:** Add/Retake đang điều hướng theo cách khiến người dùng có cảm giác quay lại màn hình camera chính; việc thêm ảnh làm mất ngữ cảnh Review.
- **Ý kiến Product Owner:** Add page mở một capture screen phụ. Sau khi chụp xong phải quay về Review với batch ảnh đang chỉnh sửa; không bắt người dùng đi lại toàn bộ flow.
- **Hướng sửa:** Tạo child flow `Review → Add page capture → Review`. Batch ảnh chỉ được commit vào Review khi capture child trả ảnh thành công; Cancel ở child không làm thay đổi batch.
- **Khuyến nghị:** Dùng cùng camera component, nhưng phân biệt mode `initial_capture` và `add_page`. Không tạo màn hình nghiệp vụ mới nếu chỉ cần một route phụ trong navigation; tên screen/ID canonical sẽ chốt sau.
- **Acceptance:** Add page giữ nguyên các ảnh cũ, thêm ảnh mới ở đúng vị trí cuối hoặc vị trí theo contract; Cancel không mất dữ liệu; đạt giới hạn 10 trang thì disable Add page với lý do rõ ràng.
- **Trạng thái:** `NEEDS_USER` — cần cập nhật flow/layout contract.

### F5-UX-005 — Gộp chọn ngôn ngữ vào Review

- **Hiện trạng:** Người dùng phải qua một screen riêng để chọn explanation language sau Review.
- **Ý kiến Product Owner:** Ngôn ngữ là một block checkbox-like ngay dưới dải ảnh và nút Add page; không cần screen chuyển tiếp riêng.
- **Hướng sửa:** Review trở thành một màn hình hợp nhất gồm: ảnh preview/carousel, Add page, language block, privacy/mock boundary, Send AI review và Cancel capture.
- **Ràng buộc phải giữ:** Explanation language vẫn khác UI language; chỉ hiển thị các ngôn ngữ đã được contract hỗ trợ; lựa chọn phải được giữ khi Add page child quay về.
- **Acceptance:** Không cần điều hướng sang `LanguageSelection` cho flow chính; language chưa chọn thì Send bị disable; lựa chọn không bị reset khi thêm/xóa ảnh.
- **Trạng thái:** `NEEDS_USER` — UX direction rõ, nhưng phải đồng bộ `KRL-SF-002`, `KRL-UL-001` và test IDs trước implementation.

### F5-UX-006 — Review action bar đơn giản và có Cancel rõ ràng

- **Ý kiến Product Owner:** Cuối Review chỉ cần `Send AI review` và `Cancel capture`; Cancel quay về Home.
- **Hướng sửa:** `Send AI review` là primary action. `Cancel capture` là secondary/destructive boundary, có confirm nếu batch chưa rỗng, và sau confirm purge ảnh/session transient rồi về Home.
- **Khuyến nghị:** Không gọi nút là `Submit` hoặc `Analyze` nếu mock; wording nên nói rõ “AI review” nhưng vẫn có nhãn mock/local ở boundary phù hợp. Không hiển thị “AI success” khi mới chỉ chạy fixture.
- **Acceptance:** Cancel không tạo ToDo, không upload ảnh, không để ảnh cũ xuất hiện khi bắt đầu flow mới; Send chỉ chạy khi có ảnh, language và privacy/mock prerequisite hợp lệ.
- **Trạng thái:** `NEEDS_USER` — cần chốt wording và confirm behavior trong flow contract.

### F5-UX-007 — Tách rõ AI success và AI failure

- **Ý kiến Product Owner:** Nếu xử lý có lỗi, giữ nguyên Review và hiển thị error box. Chỉ khi thành công mới đi tới trang giải thích AI.
- **Hướng sửa:** Mock processing trả terminal failure về Review bằng inline error box có Retry/Cancel; không điều hướng tới result screen khi không có result hợp lệ. Thành công mới mở `AI explanation`.
- **Khuyến nghị:** Giữ ảnh và language đã chọn khi Retry; không tự gửi lại nếu người dùng chưa bấm Retry. Error box không hiển thị raw exception, stack trace hoặc nội dung ảnh.
- **Acceptance:** Failure không làm mất batch; Retry dùng cùng batch/language; Cancel về Home; Success không hiển thị error box cũ.
- **Trạng thái:** `NEEDS_USER` — behavior nên được chốt vào flow/test contract.

### F5-UX-008 — AI explanation là nội dung chính; original text là accordion

- **Ý kiến Product Owner:** Trang giải thích AI phải cuộn toàn trang, phần giải thích là nội dung chính. Văn bản gốc trích xuất từ ảnh nằm trong một popup/accordion đóng-mở bên dưới để tránh chiếm chỗ. Có `Add to ToDo` và `Close`.
- **Hướng sửa:** Result screen ưu tiên explanation, document type và warning/mock label; original text nằm trong collapsed disclosure mặc định. `Add to ToDo` mở flow candidate list; `Close` kết thúc result mà không lưu ToDo.
- **Ràng buộc:** Original text không được hiểu là OCR/AI thật trong Stage 5; phải gắn mock label. Full translation nếu chưa thuộc flow này tiếp tục deferred/on-demand theo contract.
- **Acceptance:** Explanation scroll được; accordion không làm mất candidate/result state; Close không auto-save; Add to ToDo chỉ mở bước lựa chọn candidate.
- **Trạng thái:** `NEEDS_USER` — cần đồng bộ layout và wording.

### F5-UX-009 — Candidate phải có bước chọn/sửa và final save boundary

- **Ý kiến Product Owner:** Chỉ khi bấm Add to ToDo mới sang danh sách candidate. Candidate được giữ tạm; người dùng chọn một/nhiều, sửa nhanh từng item, sau đó mới chọn Save to ToDo hoặc Cancel. Cả hai kết thúc về Home.
- **Hướng sửa đề xuất:**
  1. Result screen không save.
  2. `Add to ToDo` mở `AI proposed ToDo list`.
  3. Candidate list có selected state, quick edit, validation và count.
  4. `Save to ToDo` mới gọi API cho các candidate đã chọn, với idempotency theo contract.
  5. `Cancel` purge draft/transient và về Home.
- **Lưu ý quan trọng:** Thiết kế hiện hành đã xác nhận candidate chưa chọn không auto-save và save là hành động user-confirmed, nhưng implementation hiện tại đang có nút `Save selected as ToDo` ngay trên result screen. Việc thêm một draft list và dời final save là thay đổi flow cần cập nhật contract, không được tự coi là chỉ refactor UI.
- **Khuyến nghị lưu tạm:** Stage 5 mock nên giữ draft trong memory/navigation state hoặc một transient session object có lifecycle rõ ràng; không ghi lâu dài vào database và không dùng AsyncStorage cho raw image/original text. Khi Stage 6 có server analysis session, có thể map candidate draft vào transient server session theo contract.
- **Acceptance:** Mở result không tạo ToDo; Add to ToDo không tạo ToDo; chỉ final Save mới tạo record; Cancel/Back có discard confirmation khi đã chỉnh sửa; không tạo duplicate khi retry.
- **Trạng thái:** `NEEDS_USER` — cần chốt “local transient draft” là chính sách Stage 5 và đồng bộ API/test contract.

### F5-UX-010 — Số candidate theo số hành động thực tế

- **Ý kiến Product Owner:** Một nội dung cần làm chính thì đề xuất một ToDo; nhiều nội dung cần làm thì đề xuất nhiều ToDo phù hợp.
- **Đối chiếu contract:** Điều này phù hợp với `KRL-AI-001`: một candidate cho mỗi distinct user action/deadline; không có action thì trả empty candidates và warning.
- **Hướng sửa:** Mock fixture và adapter phải tạo candidate theo action units, không cố định một hoặc nhiều item theo screen. Mỗi candidate giữ source page và có thể có due date `null`; không tự suy đoán ngày/giờ.
- **Acceptance:** Single-action fixture trả 1 candidate; multi-action fixture trả đúng số action đã định nghĩa; empty-action fixture trả 0 candidate + warning; candidate source page/order hiển thị được.
- **Trạng thái:** `CONFIRMED ALIGNMENT` — implementation/test cần làm rõ và giữ đúng contract hiện hành.

### F5-UX-011 — Payment document và nút chụp mã thanh toán

- **Ý kiến Product Owner:** Nếu nội dung là thanh toán, candidate có thể có nút chụp ảnh mã thanh toán; không thêm cũng được.
- **Đánh giá:** Đây là capability mới liên quan image/payment lifecycle, privacy và có thể cần QR/barcode handling. Nó không có đủ contract Stage 5 hiện tại và không nên được giả lập như đã hỗ trợ.
- **Đề xuất:** Ghi `DEFERRED / PENDING_OWNER_APPROVAL`. Nếu được duyệt, tách thành decision riêng: QR type, dữ liệu nào lưu, có upload hay không, link vào Payment record hay chỉ lưu image, retention và failure behavior.
- **Trạng thái:** `DEFERRED` — không triển khai trong UX correction này.

### F5-UX-012 — ToDo screen phải là nơi quản lý danh sách, không phải form tạo mới

- **Hiện trạng:** Runtime/source hiện đặt card `Create a ToDo` ở đầu danh sách, làm hành động tạo mới nổi bật hơn list.
- **Ý kiến Product Owner:** Chức năng chính của app là đọc giấy tờ; ToDo screen cần ưu tiên danh sách hiện có, sắp theo mức độ cần thiết/gần hạn, complete/edit/delete nhanh. Add ToDo chỉ là dấu cộng phụ.
- **Hướng sửa:**
  - Đặt list và view mặc định `要対応`/open items ở vị trí chính.
  - Ưu tiên overdue → due soon → importance → các item còn lại, phù hợp contract hiện hành.
  - Đưa add action thành icon `+` phụ trên header hoặc floating action nhỏ, không chiếm đầu nội dung.
  - Mỗi row có quick complete; edit/delete qua row action hoặc detail modal, có confirm cho delete.
  - Giữ empty state có CTA `+ Add ToDo` nhưng không biến form tạo mới thành nội dung chính khi đã có dữ liệu.
- **Acceptance:** Khi có ToDo, list xuất hiện trước form; default view hiển thị task cần xử lý; quick actions giữ ownership/validation; khi không có ToDo, empty state vẫn cho phép thêm mới.
- **Trạng thái:** `NEEDS_USER` — phù hợp product intent nhưng cần cập nhật layout contract/default sort nếu xác nhận.

### F5-UX-013 — Camera permission primary path phải rõ hơn

- **Hiện trạng đã làm rõ:** Nút `Allow` trên màn hình KuraLife mở permission prompt trực tiếp. Việc mở Device Settings không phải bước bắt buộc trong UX hiện tại.
- **Ý kiến/nhắc nhở:** Không đặt Settings path thành primary action. User chỉ cần bấm Allow để cấp quyền; Settings chỉ là fallback khi OS đã từ chối/permanently denied.
- **Hướng sửa đề xuất:** Đổi wording thành `Allow camera`/`Try again` theo state; chỉ hiển thị `Open Settings` sau khi OS không còn cho prompt; giải thích ngắn lý do camera cần thiết; Cancel về Home/capture boundary.
- **Acceptance:** First request hiển thị prompt trực tiếp; denied state không loop vô hạn; permanently denied state có Settings fallback; không yêu cầu người dùng tự vào Device Settings khi chưa cần.
- **Trạng thái:** `OPEN` — UX improvement, không phải lỗi runtime blocker.

## 5. Flow UX mục tiêu được đề xuất

Đây là flow đề xuất để triển khai sau khi các điểm `NEEDS_USER` được chốt; chưa phải canonical flow mới.

```text
Home
  -> Capture (initial)
  -> Review batch
       - horizontal image rail / arrows
       - selected page preview
       - X delete per thumbnail
       - Add page
       - explanation language block
       - privacy/mock boundary
       - Send AI review
       - Cancel capture -> Home
  -> Add page capture (child)
       -> Review batch
  -> Mock processing
       -> failure: Review + inline error + Retry/Cancel
       -> success: AI explanation
            - explanation scroll
            - original text accordion
            - Add to ToDo
            - Close -> Home
  -> AI proposed ToDo list
       - select one/many candidates
       - quick edit
       - optional payment-specific action only if separately approved
       - Save to ToDo -> Home
       - Cancel/discard -> Home
```

### Navigation principles

- Back từ Add page capture quay lại Review và giữ batch.
- Back/Close từ AI explanation không tạo ToDo.
- Back khỏi proposed ToDo list khi có edit/selection phải có discard confirmation.
- Cancel capture luôn xóa dữ liệu transient của flow trước khi về Home.
- Không để UI language bị thay đổi khi chọn explanation language.

## 6. Tác động contract cần đồng bộ sau khi được chốt

| Contract | Thay đổi cần xem xét | Trạng thái |
|---|---|---|
| `KRL-SF-002-screen-flow.md` | Hợp nhất Review + language, child Add page, failure quay về Review, candidate list/final save | `NEEDS_USER` |
| `KRL-UL-001-screen-layout.md` | Carousel/rail, X delete, Add page, language block, explanation accordion, ToDo list-first | `NEEDS_USER` |
| `KRL-AI-001-ai-contract.md` | Giữ candidate cardinality và transient boundary; nếu thêm draft stage phải mô tả lifecycle | `PROPOSED` |
| `KRL-SEC-001-privacy-security-design.md` | Xác nhận draft storage và purge khi cancel/background; QR/payment image nếu được duyệt | `TBD` |
| `KRL-TS-001-test-specification.md` | Thêm page counter, actual reorder, child Add page, inline failure, accordion, final-save boundary, ToDo list-first | `NEEDS_USER` |
| API/Data contracts | Chỉ sửa nếu draft hoặc QR cần server persistence; không mở rộng API cho layout-only changes | `DEFERRED` |

Không sửa canonical design trong task này vì Product Owner vừa cung cấp UX direction nhưng chưa có xác nhận rằng các thay đổi product-flow nêu trên đã trở thành baseline version mới. Không sửa PDF; trạng thái PDF liên quan là `STALE / NOT UPDATED` đối với các đề xuất chưa được canonicalize.

## 7. Đề xuất quyết định kỹ thuật của Codex

1. **Carousel state:** dùng `selectedPageId` + ordered `pages[]`; không dùng display index làm identity.
2. **Display numbering:** luôn render `index + 1`; không để zero-based internal index lọt ra UI.
3. **Add page:** child route dùng chung camera module, trả kết quả bằng navigation callback/state; cancel không mutate parent batch.
4. **Language:** giữ trong Review screen; explanation language là state riêng với UI language.
5. **Failure:** giữ Review state và hiển thị inline error; retry explicit, không auto-retry.
6. **Stage 5 draft:** ưu tiên in-memory transient state vì mock local, ít tài nguyên và dễ purge; không lưu raw image/original text vào AsyncStorage. Nếu cần survive app kill thì phải có policy riêng, không tự thêm.
7. **Final save:** chỉ POST ToDo sau nút Save to ToDo cuối cùng; sử dụng idempotency khi gọi nhiều candidate theo contract backend.
8. **Payment QR:** không triển khai cho đến khi có contract privacy/data/payment riêng.
9. **ToDo list:** dùng list-first layout và default urgent view; add là secondary action.

Các quyết định trên là đề xuất kỹ thuật trong phạm vi UX implementation. Các quyết định làm thay đổi product behavior/retention vẫn cần được chuyển thành `CONFIRMED` trong canonical docs trước khi code.

## 8. Acceptance checklist cho lần sửa UX kế tiếp

- [ ] Counter hiển thị đúng từ 1, không còn `Page 0`.
- [ ] Ảnh preview và thumbnail active luôn đổi đúng theo page đang chọn.
- [ ] Reorder cập nhật array/page order thật và được test sau delete.
- [ ] Review không còn Retake; có X delete trên từng thumbnail.
- [ ] Một trang không hiển thị nhóm control gây chật; Add page mở child capture.
- [ ] Language selection nằm trong Review; UI language không bị đổi.
- [ ] Send AI review và Cancel capture là hai action chính; Cancel về Home và purge transient state.
- [ ] Mock failure giữ Review, có inline error, Retry explicit.
- [ ] Success result ưu tiên explanation; original text là accordion.
- [ ] Result screen không auto-save; Add to ToDo chỉ mở candidate list.
- [ ] Candidate list cho phép chọn nhiều, quick edit, final save hoặc discard.
- [ ] Candidate cardinality khớp distinct actions/deadlines.
- [ ] Payment QR không được hiển thị như capability đã hỗ trợ nếu chưa được duyệt.
- [ ] ToDo screen ưu tiên list/urgency/quick actions; add là secondary.
- [ ] Camera permission first request dùng prompt trực tiếp; Settings chỉ là fallback.
- [ ] TypeScript, Jest và Android runtime smoke tests được cập nhật theo flow mới.

## 9. Antigravity challenge / verification

| Phạm vi | Trạng thái | Bằng chứng cần reviewer kiểm tra |
|---|---|---|
| Page counter/order | `OPEN` | Source state transition, unit test và Android runtime với 1/2/3 trang |
| Review layout simplification | `NOT RUN` | Screenshot/runtime walkthrough sau implementation |
| Language co-location | `NOT RUN` | Navigation test và state preservation khi Add page |
| Failure retention | `NOT RUN` | Mock failure, retry và cancel evidence |
| Candidate final-save boundary | `NOT RUN` | API request log/test database chứng minh trước final Save không có ToDo |
| ToDo list-first UX | `NOT RUN` | Android runtime với empty/open/overdue/completed data |
| Camera permission fallback | `OPEN` | First prompt, denied và permanently denied states |
| Privacy/draft lifecycle | `NOT RUN` | Storage/log inspection; không raw image/PII trong log hoặc durable storage |

## 10. Product Owner approval và phần còn deferred

Đã nhận Product Owner approval D1–D7 trong task Core UX & Flow Refinement:

- D1: Unified Review có image rail, Add page, language, Send và Cancel.
- D2: Add page là child capture, giữ batch.
- D3: AI Explanation tách riêng và explanation-first.
- D4: Candidate Review tách riêng; final Save mới ghi ToDo.
- D5: Stage 5 candidate draft chỉ là in-memory transient state.
- D6: Payment QR `DEFERRED / PENDING PRODUCT DECISION`.
- D7: ToDo list-first, ưu tiên urgency/importance.

Không còn câu hỏi chặn implementation trong phạm vi D1–D5/D7. Các quyết định mới liên quan privacy, retention hoặc Payment/QR ngoài D1–D7 vẫn phải mở review riêng.

## 11. Files và thay đổi trong task này

### 11.1. Bổ sung Product Owner — Pre-capture privacy preparation

Product Owner bổ sung một bước trước Camera: `Home → Document Preparation → Camera`. Bước này đã được triển khai ở mức core UX và canonicalized trong `KRL-SF-001` v0.8, `KRL-SF-002` v1.1 và `KRL-UL-001` v1.0.

- Người dùng phải chọn loại giấy tờ trước khi mở camera.
- Mỗi loại giấy tờ hiển thị mẫu vùng thông tin cần che bằng các black bars minh họa.
- Mẫu chỉ là hướng dẫn để người dùng tự che; không phải PII detector, automatic masking, redaction preview hoặc privacy guarantee.
- `I’m ready — open camera` chỉ bật sau khi chọn loại giấy tờ.
- `Cancel` xóa transient preparation state và quay về Home.
- Runtime Android đã quan sát: chọn `Official notice`, hiển thị 4 vùng hướng dẫn và chuyển thành công sang Camera preview.
- Trạng thái: `IMPLEMENTED / RUNTIME SMOKE VERIFIED`; full Stage 5 E2E vẫn chưa được nâng thành PASS.

- Review này được cập nhật: `review/sekkeisho/20261110-stage5-ux-flow-review.md`
- Canonical Markdown đã cập nhật trong task refinement: `KRL-SF-002`, `KRL-UL-001`, `KRL-AI-001`, `KRL-SEC-001`, `KRL-TS-001`.
- Source mobile đã thay đổi cho Review, child capture, Mock failure, Explanation, Candidate Review, ToDo list-first và API client CRUD/idempotency header.
- PDF không regenerate; artifact PDF liên quan là `STALE / NOT UPDATED`.
- Chưa commit/push.
