# KuraLife Stage 5 UX / Stage 6 task hierarchy review — 20261112

- Task / branch / worktree: Stage 5 capture-flow review and Stage 6 preparation / `main` / `C:\Sites\kuralife`
- Trạng thái: `OPEN / CANONICALIZED / IMPLEMENTATION_IN_PROGRESS`
- Loại hồ sơ: Product Owner UX review, design-gap record và implementation preparation
- Phạm vi: Capture preparation, Check-and-send flow, AI explanation, AI proposed task package, progress tracking
- Canonical Markdown: đã cập nhật các tài liệu liên quan cho Slice A; runtime verification của backend còn mở
- PDF: `STALE / NOT UPDATED` vì chưa có canonical version change và chưa regenerate/render PDF

## 1. Kết luận ngắn

Product Owner xác nhận UX hiện tại còn một số điểm gây nhầm lẫn trong luồng chụp giấy tờ và AI đề xuất ToDo. Những điểm này không chỉ là chỉnh màu hoặc căn lề; một phần ảnh hưởng trực tiếp đến navigation, trạng thái tạm, dữ liệu AI, quan hệ giữa mục tiêu và task con, API lưu ToDo và kế hoạch Notification.

Product Owner đã chọn hướng **mục tiêu + task con có quan hệ với nhau** thay cho việc lưu mỗi task độc lập. Lý do chính là KuraLife cần theo dõi tiến trình của một thủ tục từ lúc đọc giấy tờ đến khi hoàn thành mục tiêu cuối cùng.

Vì đây là quyết định ảnh hưởng Data/API/Notification, không nên triển khai Stage 6 theo mô hình task phẳng rồi thay lại sau. Cần canonicalize mô hình quan hệ trước khi nối Real AI.

## 2. Source trace và bằng chứng hiện tại

| Nguồn | Version hiện tại | Bằng chứng liên quan | Kết luận |
|---|---:|---|---|
| `sekkeisho/KRL-AI-001-ai-contract.md` | 0.8 | AI result đã có `importance` ở cấp document và `candidates[].importance`; candidate hiện có `title`, `action`, `due_date`, `source_page_nos`, `confidence`. | Document importance đã tồn tại trong AI contract nhưng chưa được thể hiện đầy đủ trong UI. |
| `sekkeisho/KRL-API-001-api-design.md` | 0.11 | `POST /todos` lưu từng Candidate; Request hiện có `title`, `action`, `category`, `importance`, `due_at`, `amount`; chưa có task plan/parent-child bundle. | API hiện tại chưa đủ để lưu một gói mục tiêu + task con nguyên tử. |
| `sekkeisho/KRL-DATA-001-data-design.md` | 1.0 | `AnalysisCandidate` có `title`, `action`, `category_code`, `importance_code`, `due_at`, `save_status`; `ToDo` chưa có quan hệ plan/parent-child. | Data design chưa mô tả tiến trình mục tiêu và task con. |
| `sekkeisho/KRL-TD-001-table-definition.md` | 1.0 | `todos` có các trường ToDo đơn lẻ; chưa có `task_plans`, `plan_id`, `parent_todo_id` hoặc thứ tự task. | Cần bổ sung mô hình dữ liệu trước khi triển khai quan hệ. |
| `sekkeisho/KRL-UL-001-screen-layout.md` | 1.0 | AI result có classification text nhưng chưa có document-importance chip; Candidate control hiện là button `Select/Selected`; Candidate edit mới chỉ có title và due date. | UI chưa phản ánh đầy đủ document importance và task package. |
| `sekkeisho/KRL-TS-001-test-specification.md` | 1.1 | Có test Candidate selection/save nhưng chưa có test cho goal/subtask progress và atomic package save. | Cần thêm test cho quan hệ và tiến trình. |

## 3. Product Owner UX review đã được整理

### 3.1 Navigation và tên màn hình

1. Màn hình hiện gọi là Review không chỉ xem ảnh; nó còn chọn ngôn ngữ, kiểm tra privacy/mock boundary và gửi AI.
2. Tên hiển thị nên đổi thành `Check and send` hoặc tiếng Nhật tương đương `送信前確認`. Giữ nguyên screen ID `SCR-DOC-002` để không làm gãy trace.
3. Ở Camera, nút đi tiếp không đặt ngang hàng với Cancel. Capture là primary action; `Continue to check` nằm thành action riêng bên dưới; Cancel nằm riêng ở cuối.

### 3.2 Before capture

1. Giữ toàn bộ nội dung trong một màn hình phụ trước Camera.
2. Document type dùng hộp select thay cho nhiều radio card chiếm chiều cao.
3. Sau khi chọn type, hiển thị mẫu vùng thông tin cần che tương ứng.
4. Đây chỉ là hướng dẫn để User tự che, không phải PII detector, automatic masking, OCR hoặc privacy guarantee.
5. `I’m ready — open camera` chỉ bật sau khi chọn type. Cancel quay về Home và xóa transient state.

### 3.3 Check and send

1. Không cần nút nhảy thẳng tới ảnh đầu/cuối. Chỉ giữ horizontal image rail, thumbnail selection và mũi tên trái/phải để chuyển ảnh.
2. Language block có một câu giải thích dưới tiêu đề, không lặp description dưới từng ngôn ngữ.
3. Sáu ngôn ngữ hiển thị thành hai hàng, mỗi hàng ba lựa chọn.
4. Nhãn tiếng Nhật dùng `日本語`, không thêm `やさしい` trong UI.
5. Explanation language không bắt buộc. Mặc định là tiếng Nhật.
6. Nếu AI gửi lỗi, quay lại Check and send, giữ ảnh/type/language và hiển thị lỗi gần nút gửi.
7. Khi quay lại do lỗi, màn hình phải scroll tới vùng lỗi ở cuối thay vì luôn về đầu.
8. Nếu xóa ảnh cuối cùng, tự động quay về Camera. Không cần xử lý Send với batch rỗng.

### 3.4 AI explanation

1. Tiêu đề chính nói về giấy tờ; bên cạnh có chip document type và chip document importance.
2. Explanation là nội dung chính và được scroll.
3. Original extracted text là link nhỏ ở cuối vùng explanation, có mũi tên lên/xuống; bấm vào mở box/popup, có X để đóng.
4. Bỏ block lớn tên `Not confirmed`. Nếu cần giữ `missing_fields`, chỉ hiển thị như thông tin phụ hoặc disclosure nhỏ.
5. `Add to ToDo` chỉ mở bước Proposed task package; mở Explanation không tạo ToDo.
6. `Close` kết thúc flow và về Home mà không lưu.

### 3.5 Proposed task package

1. Candidate selection dùng vòng tròn:
   - Chưa chọn: chỉ có viền.
   - Đã chọn: vòng tròn được tô màu.
   - Vì có thể chọn nhiều item, về mặt trợ năng đây vẫn là checkbox/multi-select, dù hình ảnh dùng vòng tròn.
2. Khi có task được chọn, hiển thị một dòng ngắn: User có thể chỉnh nội dung trước khi lưu.
3. Candidate không chỉ gồm title và date. Gói tạm đề xuất cần có tối thiểu:
   - Tên task.
   - Nội dung cần làm.
   - Lưu ý quan trọng.
   - Ngày hạn.
   - Mức độ quan trọng của task.
   - Trang nguồn.
4. Document importance và task importance là hai thông tin khác nhau:
   - Document importance: mức độ quan trọng của toàn bộ giấy tờ.
   - Task importance: mức độ quan trọng của từng việc.
5. Ngày hạn in trên giấy là dữ kiện nguồn. Không cho User sửa ngày hạn chính của giấy tờ.
6. Task con có thể có ngày riêng nếu cần. Ngày task con phải nằm từ ngày hiện tại đến không muộn hơn ngày hạn chính; dùng date picker thay vì nhập chuỗi tự do.
7. Không tự tạo ngày nếu AI không đọc được ngày.
8. Các dữ kiện lấy từ giấy như ngày hạn, trang nguồn và evidence phải được bảo vệ khỏi chỉnh sửa nhầm.
9. Nội dung do AI diễn giải nên cho phép User sửa ở mức hợp lý, vì AI có thể hiểu sai. User vẫn có thể bỏ chọn task sai.

## 4. Quyết định Product Owner đã chốt

| ID | Quyết định | Trạng thái |
|---|---|---|
| PO-DOC-001 | Đổi tên hiển thị Review thành Check and send; giữ screen ID để không gãy trace. | `CONFIRMED` |
| PO-DOC-002 | Capture tiếp tục là primary action; Continue và Cancel tách khỏi cùng một hàng. | `CONFIRMED` |
| PO-DOC-003 | Before capture dùng select cho document type và hiển thị guide tương ứng trong cùng màn hình. | `CONFIRMED` |
| PO-DOC-004 | Language mặc định là tiếng Nhật; không bắt buộc User chọn; UI dùng `日本語`. | `CONFIRMED` |
| PO-DOC-005 | AI failure quay lại Check and send, giữ transient data và scroll tới inline error. | `CONFIRMED` |
| PO-DOC-006 | Xóa ảnh cuối cùng thì quay về Camera; không gửi batch rỗng. | `CONFIRMED` |
| PO-DOC-007 | AI result hiển thị document type và document importance bằng chip; Original text là disclosure nhỏ. | `CONFIRMED` |
| PO-DOC-008 | Document importance và task importance được phân loại riêng. | `CONFIRMED` |
| PO-DOC-009 | Proposed tasks là một gói có **mục tiêu chính + task con có quan hệ** để theo dõi tiến trình. | `CONFIRMED` |
| PO-DOC-010 | Candidate draft chỉ được lưu thật sau hành động Save cuối cùng của User. | `CONFIRMED` |

## 5. Mô hình nghiệp vụ được đề xuất

### 5.1 Khái niệm dễ hiểu

Một giấy tờ tạo ra một **Task Plan**. Task Plan là một bộ việc để hoàn thành một mục tiêu.

```text
Một giấy tờ
└── Task Plan: Hoàn thành thủ tục trong giấy báo
    ├── Mục tiêu chính: Hoàn thành thủ tục
    ├── Task con: Đọc kỹ yêu cầu
    ├── Task con: Chuẩn bị giấy tờ
    ├── Task con: Điền form
    └── Task con: Nộp hồ sơ trước hạn
```

Mục tiêu chính và task con liên quan với nhau. Khi task con hoàn thành, ứng dụng có thể hiển thị tiến độ của cả Task Plan.

### 5.2 Đề xuất Data model

Tên kỹ thuật đề xuất: `task_plans`.

`task_plans` nên giữ:

- `id`.
- `user_id`.
- Tên mục tiêu chính.
- Loại giấy tờ.
- Document importance.
- Ngày hạn chính của giấy tờ.
- Trạng thái tổng hợp hoặc tính từ task con.
- Thông tin nguồn tối thiểu, không lưu raw image/original text lâu dài.

`todos` nên bổ sung quan hệ:

- `task_plan_id` nullable để ToDo thủ công cũ vẫn tồn tại độc lập.
- `parent_todo_id` nullable để thể hiện mục tiêu và task con.
- `role`: `goal` hoặc `subtask`.
- `sort_order` để giữ thứ tự AI đề xuất.
- `due_at` riêng cho từng task.
- `status_code` hiện hành.

Không lưu raw ảnh, raw prompt hoặc văn bản gốc dài hạn trong `task_plans`/`todos`.

### 5.3 Đề xuất API

Không nên gửi từng Candidate độc lập nếu User đang lưu cả một Task Plan. Nên có API bundle, ví dụ:

```text
POST /api/v1/task-plans
```

API này nhận một gói đã được User xác nhận:

- Thông tin Task Plan.
- Mục tiêu chính.
- Các task con đã chọn.
- Nội dung đã chỉnh sửa.
- Ngày hạn hợp lệ.
- Idempotency key cho toàn bộ gói.

Backend lưu Task Plan, mục tiêu và task con trong **một transaction**. Nếu một phần thất bại, không để lại một nửa Task Plan.

Các API đọc/cập nhật sau đó cần hỗ trợ:

- Lấy Task Plan và tiến độ.
- Lấy các task con.
- Complete một task con.
- Mở lại task con nếu contract cho phép.
- Xác định khi nào mục tiêu chính được xem là hoàn thành.

ToDo thủ công không thuộc Task Plan vẫn tiếp tục dùng API ToDo hiện tại.

### 5.4 Đề xuất Notification

Notification implementation vẫn thuộc Stage 7, nhưng Data/API Stage 6 cần để dành chỗ cho:

- Nhắc ngày hạn chính của giấy tờ.
- Nhắc ngày riêng của task con nếu User đặt.
- Không gửi trùng quá nhiều thông báo cho cùng một Task Plan.
- Không coi hoàn thành một task con là hoàn thành toàn bộ mục tiêu.

Chưa triển khai Notification trong review này.

## 6. Tác động đến các 設計書 đã cập nhật trong Slice A

Các tài liệu dưới đây đã được cập nhật theo quyết định `PO-DOC-009` và contract lưu Task Plan. Việc cập nhật chỉ mô tả Goal/Subtask, không mở Stage 7 Notification.

| Tài liệu | Version dự kiến | Nội dung cần cập nhật |
|---|---:|---|
| `KRL-AI-001-ai-contract.md` | 0.8 → 0.9 | Document importance; task package; `important_note`; goal/subtask relation; locked source facts. |
| `KRL-API-001-api-design.md` | 0.11 → 0.12 | `POST /task-plans`, owner-scoped progress read, atomic save, idempotency và deadline validation. |
| `KRL-DATA-001-data-design.md` | 1.0 → 1.1 | `TaskPlan`, goal/subtask relation, transient Candidate package và durable saved plan. |
| `KRL-TD-001-table-definition.md` | 1.0 → 1.1 | `task_plans`, `task_plan_id`, `parent_todo_id`, role/order/source/note/index/constraints. |
| `KRL-SF-001-screen-list.md` | 0.2 → 0.3 | Task Plan screen state và Goal/Subtask progress. |
| `KRL-SF-002-screen-flow.md` | 1.4 → 1.5 | Candidate package, final atomic save và progress flow. |
| `KRL-UL-001-screen-layout.md` | 1.3 → 1.4 | Goal/Subtask editor, circular selection, locked source facts và progress display. |
| `KRL-TS-001-test-specification.md` | 1.4 → 1.5 | Goal/subtask hierarchy, progress, locked deadline, date range, atomic save và idempotency. |

Version chỉ được tăng khi canonical Markdown thực sự được sửa. PDF sẽ được đánh dấu `STALE / NOT UPDATED` cho tới khi có regenerate và visual QA.

## 7. Capture Assistant — quyết định mới

### 7.1. Mục tiêu

Camera của KuraLife sẽ có trải nghiệm giống ứng dụng scan giấy tờ quen thuộc hơn:

- Vùng xem camera lớn gần toàn màn hình.
- Hệ thống hỗ trợ tìm biên và bốn góc của tờ giấy.
- Chỉ chấp nhận ảnh khi nhìn thấy một mặt giấy tương đối đầy đủ.
- Tự xoay và cắt ảnh theo biên giấy khi scanner hỗ trợ.
- Chỉ tăng số trang sau khi ảnh được chấp nhận, không tăng chỉ vì người dùng bấm nút chụp.

Mỗi ảnh được hiểu là một mặt giấy hoàn chỉnh. Mặt trước và mặt sau là hai trang khác nhau.

### 7.2. Kỹ thuật đa nền tảng được chọn

Product Owner đã chọn trải nghiệm document scanner kiểu ML Kit. Để KuraLife chạy được cả Android và iOS, implementation sẽ dùng API document scanner đa nền tảng của `expo-camera`:

- Android: scanner dùng Google ML Kit bên dưới.
- iOS: scanner dùng Apple VisionKit bên dưới.
- Mobile code của KuraLife gọi cùng một interface `CameraView.scanDocumentAsync()`.

Cách này giữ được trải nghiệm scan quen thuộc mà không khóa sản phẩm vào Android.

Document scanner có sẵn các chức năng chính:

- Automatic capture.
- Document edge detection.
- Auto rotation.
- Crop và chỉnh khung giấy.
- Thêm, xóa, sắp xếp trang.
- Giới hạn số trang.
- Xử lý trên thiết bị.

Quyết định này thay thế hướng tự viết thuật toán nhận diện góc bằng JavaScript hoặc tự xây OpenCV ở bước đầu. Lý do là scanner native giảm lượng mã phải tự bảo trì, đồng thời cho Android và iOS có hành vi tương đương.

### 7.3. Ranh giới UX

Các màn hình sau vẫn do KuraLife quản lý:

1. Before Capture: hướng dẫn che thông tin, chọn loại giấy tờ và hiển thị mẫu vùng cần che.
2. Camera entry: sau khi người dùng xác nhận Before Capture, mở thẳng native document scanner; không hiển thị thêm một trang "Scan document" trung gian trong luồng bình thường.
3. Check and send: chọn ngôn ngữ, kiểm tra batch ảnh và gửi AI.
4. AI Explanation và Proposed Task Plan.

Document scanner native chỉ phụ trách phần scanner/camera và trả về kết quả ảnh đã scan. Không để giao diện scanner làm mất các bước privacy guidance, document type selection hoặc candidate confirmation của KuraLife.

Lần mở đầu có thể tải module document scanner từ Google Play Services/ML Kit trên Android. Đây không phải là việc cài một ứng dụng scanner riêng của KuraLife. Nếu người dùng hủy scanner hoặc thiết bị không hỗ trợ, KuraLife chỉ hiển thị màn hình fallback để mở lại camera hoặc thoát.

### 7.4. Ảnh xấu và giới hạn bảo đảm

Capture Assistant có thể cảnh báo hoặc từ chối các trường hợp rõ ràng như:

- Thiếu góc hoặc thiếu cạnh.
- Tờ giấy nằm quá sát ngoài khung.
- Máy rung hoặc chưa ổn định.
- Ảnh quá tối, quá sáng hoặc bị lóa ở mức có thể đo được.

Tuy nhiên, hệ thống không được tuyên bố rằng mọi chữ trong ảnh chắc chắn đọc được. Người dùng vẫn cần nhìn lại ảnh trước khi gửi AI. Kiểm tra độ sáng/độ nét là hỗ trợ kỹ thuật, không thay thế xác nhận của người dùng.

### 7.5. Tác động đến Expo và kết nối iOS

SDK hiện tại đã có `expo-camera` và package này có API document scanner đa nền tảng. Vì vậy, trước mắt không cần tự thêm thư viện ML Kit Android hoặc tự viết native module riêng. Development Build chỉ trở thành bắt buộc nếu sau này cần tùy biến native sâu hơn hoặc API scanner không đủ cho UX đã chốt.

Điểm cần kiểm tra riêng trên iOS:

- iOS simulator không thể kiểm tra camera thật đầy đủ; cần iPhone thật cho camera runtime.
- iPhone thật không được dùng `127.0.0.1` để gọi Laravel trên máy phát triển. Phải cấu hình `EXPO_PUBLIC_API_BASE_URL` bằng địa chỉ LAN của máy chạy backend, giống physical Android.
- iOS simulator thường có thể dùng `127.0.0.1` để gọi host tương ứng, nhưng vẫn phải kiểm tra trên môi trường thực tế thay vì mặc định suy đoán.
- `app.json` đã có `ios.supportsTablet` và cấu hình `expo-camera` permission ở mức plugin; cần kiểm tra prebuild/permission message trên iPhone trước khi gọi PASS.

Expo Go có thể tiếp tục dùng cho phần UI và API hiện tại nếu API scanner của SDK đang có sẵn trong runtime. Nếu bản Expo Go hoặc thiết bị không cung cấp scanner, chuyển sang Development Build là phương án dự phòng.

## 8. OCR và che thông tin nhạy cảm

### 8.1. Quyết định phạm vi

Tự động phát hiện và che PII bằng OCR **DEFERRED** tới sau khi các stage chính đã hoàn thành và privacy policy được chốt rõ hơn.

Trong giai đoạn hiện tại:

- Before Capture chỉ hướng dẫn người dùng tự che thông tin nhạy cảm.
- Không tuyên bố app đã tự động phát hiện hoặc che PII.
- Không gửi ảnh qua một dịch vụ OCR bên ngoài.
- Không lưu ảnh gốc lâu dài hoặc ghi nội dung ảnh vào log.

### 8.2. Cách hiểu về OCR masking trong tương lai

OCR masking có thể được triển khai trên thiết bị bằng cách:

1. Đọc chữ hoặc vùng thông tin từ ảnh bằng OCR.
2. Tìm các vùng nhạy cảm theo quy tắc hoặc mẫu giấy tờ.
3. Che trên một bản sao ảnh.
4. Cho người dùng xem và sửa kết quả che.
5. Chỉ dùng bản đã được người dùng xác nhận nếu chính sách sau này yêu cầu gửi ảnh đã che.

Ở giai đoạn đầu, nếu OCR masking chỉ dùng để cảnh báo hoặc cho người dùng tham khảo mà ảnh gốc vẫn được gửi cho AI, đó **không phải là một privacy boundary thật sự**. Không được dùng wording khiến người dùng nghĩ rằng dữ liệu đã được bảo vệ hoàn toàn.

Nếu sau này muốn dùng ảnh đã che làm payload gửi AI, đó sẽ là một quyết định privacy/API riêng, cần cập nhật contract, test và policy trước khi code.

### 8.3. Vì sao để sau

OCR masking khó hơn việc nhận diện bốn góc giấy:

- Mẫu giấy và vị trí thông tin thay đổi.
- OCR có thể đọc sai hoặc bỏ sót chữ Nhật.
- Có thể che nhầm nội dung cần thiết cho việc giải thích AI.
- Cần quyết định rõ ảnh gốc có được giữ tạm hay không.
- Cần test nhiều loại giấy mà không dùng PII thật.

Do đó, Capture Assistant được làm trước để cải thiện chất lượng đầu vào. OCR masking sẽ là một privacy feature độc lập, không làm vội trong phần chỉnh UX hiện tại.

## 9. Kế hoạch triển khai đã sắp xếp lại

### Slice A — Canonical design finalization

- Cập nhật các contract liên quan đến task plan, goal/subtask và document importance.
- Ghi nhận document scanner đa nền tảng là hướng capture được chọn: Android ML Kit, iOS VisionKit qua `expo-camera`.
- Ghi rõ không thêm ML Kit Android package riêng trước khi kiểm tra API có sẵn trong Expo SDK 58.
- Ghi rõ Development Build là phương án dự phòng khi Expo Go không đủ khả năng hoặc cần native customization.
- Giữ OCR masking ở trạng thái `DEFERRED`.
- Chốt tên field, enum và quy tắc hoàn thành mục tiêu.

### Slice B — Capture Assistant

- Kiểm tra `CameraView.scanDocumentAsync()` trong Expo SDK hiện tại.
- Tích hợp scanner đa nền tảng: Android ML Kit bên dưới và iOS VisionKit bên dưới.
- Chọn kết quả JPEG cần cho luồng AI; không thêm PDF nếu chưa có dependency.
- Cấu hình giới hạn trang theo canonical contract.
- Kiểm tra automatic capture, thiếu góc, crop, xoay, xóa và sắp xếp trang trên Android và iOS.
- Trả kết quả scanner về Check and send mà không làm mất document type hoặc language.

### Slice C — Review và privacy guidance

- Giữ Before Capture có document type select và mẫu vùng cần che.
- Đảm bảo camera hiển thị lớn, dễ canh giấy.
- Giữ horizontal image rail, delete page và add page.
- Xóa trang cuối cùng thì quay lại Camera.
- Luồng bình thường từ Before Capture đi thẳng vào native scanner; màn hình `DocumentCapture` chỉ là lớp mở/fallback, không phải một bước UX độc lập.
- Kiểm tra lỗi gửi AI quay về Check and send và giữ transient data.

### Slice D — Backend/Data foundation cho Task Plan

- Migration `task_plans` và quan hệ ToDo.
- Constraint ownership và parent cùng User.
- Transaction lưu mục tiêu cùng task con.
- API tạo/đọc/cập nhật/tiến độ phù hợp.
- Idempotency để retry không tạo trùng.

### Slice E — AI contract/mock và Candidate Review

- Mock result có document importance.
- Mock result có một mục tiêu chính và các task con.
- Candidate có `title`, `action`, `important_note`, `due_at`, task importance và source/evidence.
- Deadline trích xuất từ giấy tờ không được sửa.
- Ngày task con chỉ được chọn trong khoảng hợp lệ.
- Chỉ lưu cả gói sau hành động Save cuối cùng.

### Slice F — Runtime verification

- Kiểm thử scanner trên Android Development Build.
- Kiểm thử một mặt giấy và nhiều mặt giấy.
- Kiểm thử ảnh thiếu góc, ảnh tối, ảnh rung và ảnh bị lóa.
- Kiểm thử xóa ảnh cuối, cancel và quay lại.
- Kiểm thử một task con, nhiều task con, chọn/bỏ chọn và sửa task.
- Kiểm thử lưu cả gói, lỗi giữa chừng và retry không tạo duplicate.
- Kiểm thử hoàn thành task con và cập nhật tiến độ mục tiêu.
- Kiểm thử không lẫn dữ liệu giữa hai User.

### Slice G — OCR masking sau các stage chính

- Chỉ bắt đầu sau khi privacy policy và retention decision được chốt.
- Dùng dữ liệu giả hoặc tài liệu đã ẩn danh.
- Xây on-device OCR proof-of-concept.
- Hiển thị preview vùng được che để người dùng xác nhận.
- Quyết định riêng việc payload gửi AI là ảnh gốc hay ảnh đã che.
- Không gọi OCR masking là hoàn thành cho tới khi có test phát hiện bỏ sót và che nhầm.

## 10. Những việc chưa triển khai trong review này

- Chưa hoàn thiện toàn bộ mobile source; Slice B đã có adapter, test và integration vào camera flow.
- Các canonical Markdown liên quan đã được cập nhật version và contract cho Task Plan; vẫn cần review độc lập sau khi có runtime evidence.
- Đã kiểm thử document scanner trên Android emulator: mở được native scanner, tải module Google Play Services/ML Kit lần đầu, chụp và trả ảnh về Review.
- Chưa kiểm thử scanner trên iPhone thật.
- Chưa tạo Expo Development Build; chưa cần nếu Expo Go cung cấp API scanner đủ dùng.
- Đã thêm migration/API cơ sở cho Task Plan trong Slice A; chưa có runtime evidence vì PHPUnit và Artisan trong container hiện bị treo.
- Chưa tích hợp Real AI.
- Chưa triển khai OCR masking.
- Chưa triển khai Notification.
- Chưa triển khai Payment QR.
- Chưa thay đổi retention/privacy policy.
- Chưa commit/push.

### 10.1. Tiến độ Slice B hiện tại

Đã hoàn thành một lát nhỏ ở workspace chính:

- Đã thêm `mobile/src/document/scannerAdapter.ts`.
- Adapter dùng contract thực tế của Expo SDK 58: kết quả scanner có `pages: string[]`.
- Đã thêm `mobile/src/document/scannerAdapter.test.ts`.
- Adapter giữ thứ tự trang, giới hạn tổng số trang, xử lý cancel/empty result và tạo `DocumentPage` transient.
- Adapter được dùng qua `useDocumentScannerCapture` ở Before Capture và Review; `DocumentCapture` route/screen trung gian đã được loại bỏ.
- Add-page mode chỉ nhận tối đa một trang và giữ batch hiện tại khi cancel/empty result.
- Đã sửa hành vi xóa trang cuối: thay màn hình Review rỗng bằng màn hình Capture để người dùng chụp lại.
- Đã đổi Camera entry: nút `I’m ready — open camera` gọi native scanner trực tiếp từ Before Capture; đã bỏ route và màn hình `DocumentCapture` khỏi navigation. Nếu chưa cấp quyền, app yêu cầu quyền camera trực tiếp; nếu hủy scanner, vẫn có nút mở lại. Android emulator đã xác nhận đường đi trực tiếp này.
- Explanation language đã được chốt thành một Select box duy nhất. Mô tả được rút gọn và khi không chọn, hệ thống dùng tiếng Nhật.

Verification của lát này:

- `npm --prefix mobile test -- --runTestsByPath src/document/scannerAdapter.test.ts`: PASS, 5 tests.
- `npm --prefix mobile test -- --runInBand`: PASS, 7 suites / 21 tests.
- `npm --prefix mobile run typecheck`: PASS.
- `git diff --check` cho adapter, test và camera screen: PASS.

### 10.2. Android runtime evidence

- Android emulator: Pixel 8a API 36 trong Android Studio.
- `CameraView.scanDocumentAsync()` mở được native document scanner trong Expo Go.
- Lần chạy đầu tải module document scanner từ Google Play Services; đây là bước khởi tạo của runtime, không phải lỗi ứng dụng.
- Scanner nhận diện vùng giấy trong cảnh test, cho phép xem trước/crop/filter/rotate/delete và trả ảnh về màn hình Review.
- Add page đã được kiểm tra: Review hiển thị đúng `1 / 2` và hai thumbnail sau khi thêm trang.
- Sau khi xóa trang cuối, runtime mở thẳng native scanner; không còn màn hình Review rỗng làm bước trung gian.
- Xóa trang có hộp xác nhận; trước bản sửa, xóa trang cuối được tái hiện là đưa tới Review rỗng. Sau khi chuyển thao tác sang scanner trực tiếp, runtime đã xác nhận xóa trang cuối mở thẳng native scanner.
- Ảnh test là cảnh mặc định của emulator, không phải giấy tờ thật; chưa kết luận chất lượng scan, độ đủ góc hoặc khả năng đọc chữ.

Trong lúc đối chiếu, phát hiện bản triển khai đầu tiên của agent dùng tên field không đúng (`scannedImages`). Đã sửa về `pages` theo type thực tế trong `mobile/node_modules/expo-camera` trước khi giữ lại thay đổi.

## 11. Trạng thái review

- Product Owner decision về mô hình mục tiêu + task con: `CONFIRMED FOR CANONICALIZATION`.
- Product Owner decision dùng trải nghiệm ML Kit-style document scanner đa nền tảng: `CONFIRMED FOR CANONICALIZATION`.
- Mapping kỹ thuật: Android ML Kit + iOS VisionKit thông qua `expo-camera`: `TECHNICAL DECISION / VERIFY AT RUNTIME`.
- Expo Development Build: `DEFERRED / USE ONLY IF EXPO GO OR CUSTOM NATIVE UX REQUIRES IT`.
- OCR masking: `DEFERRED AFTER MAIN STAGES`.
- Việc giữ ảnh gốc làm payload AI trong giai đoạn OCR chưa triển khai: `CURRENT MOCK/LEGACY BEHAVIOR — NOT A PRIVACY GUARANTEE`.
- Các đề xuất kỹ thuật về tên bảng, endpoint và transaction: `PROPOSED` cho tới khi canonical Markdown được cập nhật.
- Slice B adapter review: `VERIFIED` về static scope; Jest/typecheck trong worktree coordinator `NOT RUN` do thiếu dependencies.
- Overall independent review của refinement: `NOT RUN`.
- Implementation: `SLICE A TASK-PLAN IMPLEMENTED / BACKEND RUNTIME VERIFIED / MOBILE RUNTIME NOT VERIFIED`.
- Task Plan verification: mobile typecheck `PASS`; mobile Jest `7 suites / 23 tests PASS`; PHP syntax `PASS`; SQLite PHPUnit `21 tests / 160 assertions PASS`; PostgreSQL integration `3 tests / 14 assertions PASS`.
- Candidate combo UX correction: Goal単体が常時選択される見え方と個別Subtask選択を廃止し、Goal + 全Subtaskを包む外側のTask Plan comboを一つの選択対象に変更。combo選択後だけSubtaskを編集でき、Goalは固定表示とした。mobile Jestはこの回帰テスト追加後 `7 suites / 23 tests PASS`。
- Task Plan runtime: development migrations `PASS`; HTTP smoke `REGISTER 201`, `CREATE 201`, idempotent retry `200`, progress `0/1 -> 1/1`, health `200`; synthetic data cleaned and verified absent.
- Root cause đã xử lý: Task Plan controller tạo ToDo qua relation nhưng `$fillable` loại `user_id`; chuyển sang internal `make()` + gán owner trực tiếp trước `save()`, không mở mass assignment cho client.
- Review status: `OPEN / COMBO UX IMPLEMENTED / ANDROID RUNTIME NOT VERIFIED / NEXT: ANDROID CANDIDATE REVIEW RUNTIME TEST`.

## 12. Prompt và chỉnh sửa combo theo review mới nhất

Product Owner bổ sung các quy tắc cho AI:

- Chỉ đề xuất Task có mục tiêu rõ ràng và có ích trong thực tế; không tạo Task chung chung chỉ để đủ Goal/Subtask.
- Một hành động độc lập có thể là `standalone`; chỉ dùng Goal + Subtask khi các hành động thực sự thuộc cùng một gói.
- JSON của mỗi Task phải có `title`, `action`, `important_note`, `due_date`, `importance` và `source_page` phù hợp. Không đoán dữ kiện thiếu.
- Explanation và nội dung Task phải dùng cách diễn đạt tự nhiên của ngôn ngữ yêu cầu. `ja_simple` dùng từ vựng/ngữ pháp khoảng N3, kết thúc bằng bước tiếp theo và điều cần lưu ý.

Đã cập nhật Prompt contract `KRL-AI-001` từ `0.9` lên `1.0`, thêm `sort_order`, `next_steps`, `cautions`, standalone/Task Plan branching và quy tắc không bịa. API/Data/Table/Screen/Flow/Test Markdown liên quan cũng đã tăng version và đồng bộ.

Candidate Review hiện hỗ trợ:

- Xóa một Subtask khỏi combo transient.
- Thêm Subtask thủ công với title, nội dung, lưu ý và hạn chót.
- Đưa Subtask lên/xuống một bước để quyết định thứ tự.
- Subtask thêm thủ công giữ `source_page_no: null`; hệ thống không tự bịa số trang.

Verification sau thay đổi:

- Mobile typecheck: `PASS`.
- Mobile Jest: `7 suites / 24 tests PASS`.
- PHP syntax của TaskPlan controller và Feature test: `PASS`.
- Backend PHPUnit targeted runtime: `NOT VERIFIED`. Lệnh `php artisan test` trong container không trả output sau khoảng 30 giây và đã được dừng; PHPUnit trực tiếp trên Windows bị chặn vì host PHP `8.2.24` trong khi PHPUnit yêu cầu PHP `>= 8.3`. Không coi đây là PASS.
- Android runtime của Add/Remove/Reorder Subtask: `NOT VERIFIED` trong lượt này.

Standalone AI result đã được chốt trong contract nhưng Mobile Stage 5 Mock hiện vẫn dùng flow Task Plan Goal + Subtask. Luồng lưu standalone qua `POST /todos` sẽ được kiểm chứng khi nối Real AI/Stage 6; không giả nhận đã hoàn thành trong Stage 5.

Checkpoint restart: `_work/notes/20261112-stage5-prompt-combo-checkpoint.md`.
