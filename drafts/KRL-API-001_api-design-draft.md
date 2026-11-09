---
document_id: KRL-API-001
document_name: API設計書（Web API）
project_name: KuraLife
version: 0.3
date: 2026/10/30
author: TRUONG THI KIM THUONG
group: ASIA UNITY
status: Draft - decision complete; external verification pending
---

# API設計書（Web API）

| 項目 | 内容 |
|---|---|
| プロジェクト名 | KuraLife |
| 文書名 | API設計書（Web API） |
| 文書コード | KRL-API-001 |
| バージョン | 0.3 |
| 作成日 | 2026/10/30 |
| 作成者 | TRUONG THI KIM THUONG |
| グループ名 | ASIA UNITY |
| ステータス | Draft - decision complete; external verification pending |

## 1. 文書の目的

Tài liệu này là bản thảo contract cho Web API của KuraLife. Mục tiêu là để nhóm biết:

- Mobile app cần gọi API nào ở mỗi Screen/Flow.
- Request và response chính gồm những dữ liệu nào.
- Lỗi nào cần trả về, hiển thị ra sao và User có thể phục hồi thế nào.
- Dữ liệu nào là `Transient`, dữ liệu nào chỉ được lưu sau khi User xác nhận.

Đây là bản thảo contract đã hoàn thành các quyết định ở cấp hệ thống. Physical database, AI JSON schema chi tiết và điều khoản hiện hành của nhà cung cấp vẫn phải được kiểm tra ở tài liệu/chủ thể tương ứng trước khi triển khai thật.

## 2. 対象・範囲

### 2.1 Phạm vi MVP

- React Native mobile app gọi Laravel Web API.
- Đăng ký, đăng nhập, kiểm tra Session và đăng xuất.
- Dashboard, ToDo list, ToDo detail và Payment history.
- Upload nhiều trang giấy tờ, kiểm tra chất lượng và gửi AI.
- Nhận kết quả AI, Retry tối đa một lần và giữ ảnh tạm để quay lại Review khi lỗi lần hai.
- Lưu từng Candidate do User chọn thành ToDo.
- Lưu invoice image tùy chọn; Retry ảnh chỉ từ ToDo detail.
- Profile, Notification setting và yêu cầu xóa Account.

### 2.2 OUT OF SCOPE

- Bank hoặc đơn vị thu tiền xác nhận Payment.
- Auto bank verification.
- Related-document check, AI follow-up detection và Procedure Flow.
- Next.js Web.
- API public cho bên thứ ba.

## 3. Trạng thái và quy ước

| Label | Ý nghĩa |
|---|---|
| `CONFIRMED` | Đã được xác nhận trong Function List, Screen Flow hoặc quyết định mới nhất. |
| `DESIGN DECISION` | Phương án được chọn ở bản thảo theo góc nhìn hệ thống và User. Cần review trước khi thành chính thức. |
| `PROPOSED` | Đề xuất để nhóm xem xét. |
| `TBD` | Chưa đủ thông tin hoặc cần chốt ở Data/Architecture/AI design. |
| `OUT OF SCOPE` | Không làm trong MVP. |
| `PARTIAL` | Đã xác định một phần, còn thiếu chi tiết. |

### 3.1 Nguồn truy vết

| Tài liệu | Vai trò |
|---|---|
| `KRL-FL-001` | Function và FR cần được API hỗ trợ. |
| `KRL-SF-002` | User action, Screen transition, Save và Error flow. |
| `KRL-UL-001` | Component, state và dữ liệu cần hiển thị trên màn hình. |
| `KRL-DATA-001` | Logical entity, lifecycle, privacy và quan hệ dữ liệu - chưa có bản duyệt. |
| `KRL-AI-001` | Input/output JSON và quy tắc AI - tách riêng khỏi tài liệu này. |

## 4. Kiến trúc và nguyên tắc chung

```text
React Native mobile app
        |
        | HTTPS / JSON / multipart upload
        v
Laravel API (/api/v1)
   |          |            |
   v          v            v
PostgreSQL  Gemini API   Supabase Storage
Supabase    (adapter)    private bucket
```

### 4.1 Quy ước request

| Mục | Quy ước | Trạng thái |
|---|---|---|
| Base URL | `/api/v1` | `DESIGN DECISION` |
| Protocol | HTTPS | `CONFIRMED` theo architecture hiện tại |
| Format | JSON UTF-8; upload dùng `multipart/form-data` | `DESIGN DECISION` |
| Field của API | `snake_case`; UI component ID vẫn giữ camelCase | `DESIGN DECISION` |
| Timezone | Server dùng Japan timezone; dữ liệu thời gian lưu dạng ISO 8601 | `CONFIRMED` một phần |
| Request ID | Client gửi `X-Request-Id` nếu có; Server luôn trả `request_id` | `DESIGN DECISION` |
| Idempotency | Dùng `Idempotency-Key` cho AI send, ToDo save và invoice image upload | `DESIGN DECISION` |
| UI language | Không dùng thay cho AI explanation language | `CONFIRMED` |

### 4.2 Authentication và header

```text
Authorization: Bearer <access_token>
Accept: application/json
Content-Type: application/json
X-Request-Id: <client-generated-id>
Idempotency-Key: <unique-key-for-retryable-write>
```

| Nội dung | Quyết định |
|---|---|
| Cơ chế | `DESIGN DECISION`: Laravel Sanctum personal access token, gửi bằng Bearer token. |
| Token expiry | `DESIGN DECISION`: access token sống 30 ngày; revoke ngay khi logout, đổi mật khẩu hoặc xóa Account. MVP chưa có refresh token. |
| Package | `DESIGN DECISION`: dùng Laravel Sanctum; nếu Architecture review phát hiện giới hạn, chỉ thay adapter auth, không đổi contract API. |
| Session expired | Trả `401`; app xóa transient data và chuyển về Login theo Screen Flow. |
| User ownership | API chỉ trả dữ liệu thuộc User đang đăng nhập. Không nhận `user_id` từ client cho resource của chính User nếu không cần. |

### 4.3 Response thành công

```json
{
  "data": {},
  "meta": {},
  "request_id": "[SAMPLE] request-01"
}
```

`meta` có thể bỏ khi không cần pagination. Không trả password, access token cũ, raw AI prompt hoặc ảnh gốc trong response thường.

### 4.4 Response lỗi chung

```json
{
  "error": {
    "code": "[SAMPLE] VALIDATION_ERROR",
    "message": "[SAMPLE] 入力内容を確認してください。",
    "details": {
      "field": "due_at"
    }
  },
  "request_id": "[SAMPLE] request-01"
}
```

| HTTP | Error code mẫu | UI xử lý |
|---:|---|---|
| 400 | `INVALID_REQUEST` | Hiển thị lỗi request, không Retry tự động. |
| 401 | `UNAUTHENTICATED` / `SESSION_EXPIRED` | Xóa transient data, chuyển Login. |
| 403 | `FORBIDDEN` | Hiển thị không có quyền, không lặp Retry. |
| 404 | `RESOURCE_NOT_FOUND` | Quay lại list hoặc reload. |
| 409 | `CONFLICT` / `DUPLICATE_REQUEST` | Dùng kết quả trước đó hoặc yêu cầu User reload. |
| 413 | `FILE_TOO_LARGE` | Yêu cầu chọn/chụp ảnh khác. Giới hạn là 5 MB/page và 30 MB/batch. |
| 422 | `VALIDATION_ERROR` / `QUALITY_NG` | Hiển thị field hoặc quality error, User sửa rồi gửi lại. |
| 429 | `RETRY_LIMIT` / `RATE_LIMITED` | Không cho Retry thêm trong cùng Batch. |
| 500 | `INTERNAL_ERROR` | Error state + Retry có giới hạn. |
| 502/503 | `AI_PROVIDER_ERROR` / `DEPENDENCY_UNAVAILABLE` | AI Error + Retry theo Flow. |

## 5. Danh sách Interface

| API ID | Method / Path | Mục đích | Screen / Flow | Auth |
|---|---|---|---|---|
| `API-AUTH-001` | `POST /auth/register` | Tạo Account và Session | `SCR-AUTH-001` | No |
| `API-AUTH-002` | `POST /auth/login` | Đăng nhập | `SCR-AUTH-002` | No |
| `API-AUTH-003` | `GET /auth/session` | Kiểm tra Session khi mở app | App launch | Bearer |
| `API-AUTH-004` | `POST /auth/logout` | Revoke Session | Profile / Session expired | Bearer |
| `API-HOME-001` | `GET /dashboard` | Lấy priority, ToDo preview và Payment summary | `SCR-HOME-001` | Bearer |
| `API-HOME-002` | `GET /dashboard/payments` | Lấy thêm Payment record khi Expand | `SCR-HOME-001` | Bearer |
| `API-DOC-001` | `POST /analysis-sessions` | Gửi pages và tạo AI analysis session tạm | `SCR-DOC-002` → `SCR-AI-001` | Bearer |
| `API-DOC-002` | `GET /analysis-sessions/{session_id}` | Lấy status/result của AI | `SCR-AI-001` | Bearer |
| `API-DOC-003` | `POST /analysis-sessions/{session_id}/retry` | Retry AI một lần | `SCR-AI-001` | Bearer |
| `API-DOC-004` | `DELETE /analysis-sessions/{session_id}` | Cancel và purge transient data | Cancel / Confirm modal | Bearer |
| `API-AI-QUOTA-001` | `GET /ai/quota` | Hiển thị quota còn lại; backend vẫn là nơi kiểm tra cuối | `SCR-DOC-002` / `SCR-AI-001` | Bearer |
| `API-TODO-001` | `POST /todos` | Lưu một Candidate thành ToDo | `MOD-TODO-001` | Bearer |
| `API-TODO-002` | `GET /todos` | Lấy ToDo list theo filter/sort | `SCR-TODO-001` | Bearer |
| `API-TODO-003` | `GET /todos/{todo_id}` | Lấy ToDo detail | `MOD-TODO-001` | Bearer |
| `API-TODO-004` | `PATCH /todos/{todo_id}` | Sửa ToDo | `MOD-TODO-001` | Bearer |
| `API-TODO-005` | `POST /todos/{todo_id}/complete` | Ghi nhận User đã hoàn thành | `MOD-TODO-001` | Bearer |
| `API-TODO-006` | `DELETE /todos/{todo_id}` | Xóa ToDo | `MOD-TODO-001` | Bearer |
| `API-IMG-001` | `POST /todos/{todo_id}/invoice-image` | Lưu invoice image tùy chọn | `MOD-TODO-001` | Bearer |
| `API-PROFILE-001` | `GET /me` | Lấy thông tin Account | `SCR-PROFILE-001` | Bearer |
| `API-PROFILE-002` | `PATCH /me` | Cập nhật Profile | `SCR-PROFILE-001` | Bearer |
| `API-NOTIF-001` | `GET /me/notification-settings` | Lấy App notification setting | `SCR-PROFILE-001` | Bearer |
| `API-NOTIF-002` | `PATCH /me/notification-settings` | Cập nhật App notification setting | `SCR-PROFILE-001` | Bearer |
| `API-ACCOUNT-001` | `DELETE /me` | Yêu cầu xóa Account | `MOD-AUTH-001` | Bearer |

`API-DOC-*` dùng dữ liệu tạm. `API-TODO-001` là ranh giới từ Candidate chưa lưu sang dữ liệu User đã xác nhận.

## 6. Interface detail chính

### 6.1 Authentication

#### API-AUTH-001 - Register

`POST /api/v1/auth/register`

**Input**

| Field | Type | Required | Rule |
|---|---|---:|---|
| `email` | string | Yes | Normalize lowercase; tối đa 254 ký tự; format email hợp lệ. |
| `password` | string | Yes | 12-72 ký tự; không bắt buộc pattern ký tự đặc biệt; không ghi log raw password. |
| `password_confirmation` | string | Yes | Phải khớp password. |

**Output thành công**: `201 Created`, trả `user` tối thiểu và access token/session theo cơ chế được chốt.

**Error chính**: `VALIDATION_ERROR`, `EMAIL_ALREADY_EXISTS`, `DEPENDENCY_UNAVAILABLE`.

#### API-AUTH-002 - Login

`POST /api/v1/auth/login`

**Input**: `email`, `password`.

**Output thành công**: `200 OK`, trả `user`, `access_token` hoặc session result và thời hạn nếu có.

**Error chính**: `INVALID_CREDENTIALS`, `VALIDATION_ERROR`, `DEPENDENCY_UNAVAILABLE`.

Login thất bại liên tiếp từ cùng Account/IP bị rate limit 5 lần trong 15 phút; trả `429 AUTH_RATE_LIMITED` và không tiết lộ email có tồn tại hay không.

#### API-AUTH-003 - Session check

`GET /api/v1/auth/session`

**Output thành công**: `200 OK`, `session_status: valid` và User summary.

**Output khi hết hạn**: `401 SESSION_EXPIRED`. App không khôi phục ảnh, AI result hoặc Candidate chưa lưu.

#### API-AUTH-004 - Logout

`POST /api/v1/auth/logout`

Server revoke token/session hiện tại. Client xóa token local và transient data sau khi nhận kết quả thành công hoặc xác định Session đã hết hạn.

### 6.2 Dashboard và Payment

#### API-HOME-001 - Dashboard

`GET /api/v1/dashboard`

**Output chính**

| Field | Nội dung |
|---|---|
| `priority_summary` | Số ToDo theo `overdue`, `due_soon`, `normal`, `completed`. |
| `todo_preview` | Tối đa 5 ToDo chưa hoàn thành để hiển thị trên Home. |
| `payment_summary` | Payment record gần đây, không gộp record cùng tháng/cùng loại. |
| `notification_summary` | Trạng thái app setting; OS permission là device state. |
| `dashboard_state` | `loading` chỉ là UI state; API trả success/empty/error. |

`due_at = null` hoặc `未確認` thì không tạo notification và không được xếp như một ngày chắc chắn.

#### API-HOME-002 - Payment expand

`GET /api/v1/dashboard/payments?billing_month=YYYY-MM&page=1&per_page=20`

Dùng khi User mở rộng Payment area. Response phải giữ từng record riêng biệt.

| Field | Ý nghĩa |
|---|---|
| `billing_month` | Tháng phát sinh khoản phí. |
| `issued_at` | Ngày phát hành nếu biết. |
| `due_at` | Hạn thanh toán nếu biết. |
| `paid_at` | Ngày User đánh dấu đã thanh toán. |
| `payment_state` | `unpaid`, `paid_by_user`, `unconfirmed`. |
| `source_todo_id` | ToDo liên quan nếu có. |

`paid_by_user` không có nghĩa là ngân hàng hoặc đơn vị thu tiền đã xác nhận.

### 6.3 Analysis session và AI

#### API-DOC-001 - Create analysis session

`POST /api/v1/analysis-sessions`

**Content-Type**: `multipart/form-data`

| Field | Type | Required | Nội dung |
|---|---|---:|---|
| `pages[]` | image[] | Yes | 1-10 ảnh, giữ đúng thứ tự gửi lên. |
| `explanation_language` | enum | Yes | `ja_simple`, `vi`, `my`, `ne`, `id`, `km`. |
| `quality_warning_acknowledged` | boolean | Conditional | Bắt buộc `true` nếu có Quality `注意`. |
| `privacy_review_status` | enum | Yes | Chỉ `confirmed` mới được gọi Provider; `required/blocked` bị từ chối trước enqueue. `PROPOSED`. |
| `client_batch_id` | string | Yes | ID tạm để chống gửi trùng. |

**Precondition**

- Quality `NG` không được gọi API.
- Quality `注意` chỉ được gọi khi User đã xác nhận.
- AI explanation language phải được chọn.
- Backend kiểm tra quota trước khi enqueue job; Mobile không được tự quyết định quota.
- User chỉ có tối đa `5` lần gọi Gemini/ngày theo Japan time. Một lần gọi provider thành công hoặc thất bại sau khi đã gửi request đều tính là một lần.
- Nếu quota hết, trả `429 AI_DAILY_LIMIT_REACHED` và không gửi request đến Gemini.
- Backend phải tự kiểm tra lại `privacy_review_status`; flag từ Mobile không phải security boundary. `required/blocked` trả `PRIVACY_REVIEW_REQUIRED/PRIVACY_BLOCKED`, không enqueue và không trừ quota.

**Output**: `202 Accepted` với `analysis_session_id`, `status: analyzing`, `page_count`, `retry_count: 0`, `quota_remaining`.

**Privacy**: ảnh và kết quả là `Transient`, không trở thành dữ liệu lâu dài chỉ vì API trả result. API key của Gemini không bao giờ nằm trong Mobile app.

#### API-DOC-002 - Get analysis result

`GET /api/v1/analysis-sessions/{session_id}`

**Status**: `analyzing`, `result`, `error`, `cancelled`, `expired`.

Khi `result`, response chứa:

- `classification`: `行政`, `保険`, `税金` hoặc `分類不明`.
- `importance`: giá trị hoặc `未判定`.
- `explanation`: giải thích theo language đã chọn.
- `candidates[]`: Candidate có `candidate_id`, `title`, `action`, `due_at`, `amount`, `category`, `importance`, `source_page`.
- `translation_available`: có thể mở `MOD-AI-001`; việc mở translation không lưu ToDo.

Không điền giá trị giả cho `due_at`, `amount` hoặc `classification` khi AI không xác định được.

#### API-DOC-003 - Retry AI

`POST /api/v1/analysis-sessions/{session_id}/retry`

**Rule**

- Chỉ cho Retry khi session ở `error`.
- Cùng Batch chỉ được Retry một lần.
- Retry cũng tiêu tốn một lượt quota vì tạo thêm một provider request.
- Retry lần hai vẫn lỗi: trả `AI_REVIEW_REQUIRED`, giữ ảnh tạm để User quay lại Review hoặc Cancel.
- Không cho lần Retry thứ ba trong cùng Batch.
- Nếu User sửa/thêm/xóa page ở Review thì tạo analysis session mới và reset retry count.

#### API-DOC-004 - Cancel and purge

`DELETE /api/v1/analysis-sessions/{session_id}`

Xóa Candidate chưa lưu, AI result và ảnh chưa lưu. Gọi khi User xác nhận `保存せずに戻りますか`, Logout, Session expired hoặc timeout server.

Background lâu hơn 5 phút phải được xử lý như expired và purge theo Flow. Job purge chạy định kỳ; không để transient image hoặc AI result tồn tại vô thời hạn.

#### API-AI-QUOTA-001 - Quota information

`GET /api/v1/ai/quota`

**Output**

```json
{
  "data": {
    "daily_limit": 5,
    "used": 2,
    "remaining": 3,
    "reset_at": "[SAMPLE] 2026-10-31T00:00:00+09:00",
    "timezone": "Asia/Tokyo"
  }
}
```

Quota này chỉ để hiển thị và giúp User hiểu trạng thái. Backend vẫn phải kiểm tra lại ở `POST /analysis-sessions` để chống gọi song song hoặc sửa request từ client.

### 6.4 Gemini API integration và usage control

#### 6.4.1 Provider và adapter

- Provider ban đầu của MVP: **Gemini API**.
- Mobile app không gọi Gemini trực tiếp. Chỉ Laravel backend được gọi provider.
- Laravel dùng interface nội bộ `AiDocumentAnalyzer`; implementation ban đầu là `GeminiDocumentAnalyzer`.
- Contract của Mobile chỉ biết `analysis_session`, `status`, `result` và `error`; không phụ thuộc tên model hoặc SDK Gemini.
- API key lưu ở backend secret/env; không commit vào Git, không build vào React Native và không trả về response.

Đây là quyết định để sau này có thể đổi model/provider mà không đổi Screen, API của Mobile hoặc ToDo flow.

#### 6.4.2 Model và request processing

| Mục | Quyết định |
|---|---|
| Model ID | Cấu hình bằng `GEMINI_MODEL_ID`, không hard-code trong Mobile. Model cụ thể chọn sau benchmark. |
| Input | Ảnh theo đúng thứ tự page + instruction cố định + `explanation_language`. |
| Output | Gemini output phải được parse vào schema nội bộ trước khi trả cho Mobile. Không trả raw provider JSON. |
| Queue | API trả `202`; Laravel queue xử lý analysis bất đồng bộ. MVP dùng database-backed queue để không phải thêm Redis. |
| Provider timeout | 60 giây cho một provider request; session tổng cộng hết hạn sau 5 phút. |
| Concurrent request | Mỗi User chỉ có một analysis session đang xử lý; request thứ hai trả `409 ANALYSIS_ALREADY_RUNNING`. |
| Page limit | Tối đa 10 pages/batch; server kiểm tra lại dù Mobile đã kiểm tra. |
| File limit | JPEG/PNG; tối đa 5 MB/page và 30 MB/batch sau client compression. Exact limit có thể điều chỉnh theo test thiết bị. |

#### 6.4.3 Quota, cost và usage log

| Rule | Giá trị quyết định |
|---|---|
| User quota | 5 provider requests/User/ngày. Reset lúc 00:00 theo `Asia/Tokyo`. |
| Tính lượt | Request đã được backend gửi đến Gemini đều tính, kể cả provider trả lỗi. Quality `NG`, quota hết hoặc request bị block trước provider không tính. |
| Retry | Retry AI tính thêm một lượt. Không có Retry lần ba trong cùng Batch. |
| Backend source of truth | Counter nằm ở backend; không tin số lượt do Mobile gửi lên. |
| Global circuit breaker | Có config `AI_GLOBAL_DAILY_LIMIT` và `AI_ENABLED`; khi chạm giới hạn thì block toàn bộ AI request với thông báo bảo trì/quota. Giá trị tùy môi trường, phải set trước khi chạy school pilot. |
| Usage log | Lưu `jst_date`, user reference, model ID, page count, result status, duration và estimated usage nếu provider trả về. Không lưu ảnh, prompt raw hoặc nội dung PII. |
| Usage retention | Giữ usage aggregate 30 ngày cho QA/cost review, sau đó purge hoặc aggregate tiếp. |

Quota `5 lần/ngày` là giới hạn sản phẩm của KuraLife, không phải cam kết rằng Gemini Free Tier luôn cho đúng con số đó. Quota của provider và điều khoản hiện hành phải được kiểm tra riêng trước khi dùng dữ liệu thật.

#### 6.4.4 Privacy gate theo giai đoạn

| Giai đoạn | Cách dùng AI | Điều kiện |
|---|---|---|
| Development | `AI_MODE=mock` hoặc Gemini với giấy tờ giả/anonymized | Không dùng họ tên, địa chỉ, mã bảo hiểm hoặc ảnh thật. |
| School test | Gemini qua backend, vẫn giữ quota 5/ngày/User | Chỉ dùng test document đã được nhóm cho phép; usage log không chứa raw content. |
| Public release | Chỉ bật sau khi xác minh data-use/retention của provider và budget | Nếu điều khoản không phù hợp với PII, không gửi dữ liệu thật; phải đổi config/provider. |

Kết luận thiết kế: **Free Tier chỉ là phương án kiểm thử, không phải căn cứ để cho phép xử lý dữ liệu cá nhân trong production.**

### 6.5 ToDo và Candidate save

#### API-TODO-001 - Save one Candidate

`POST /api/v1/todos`

Mỗi lần gọi chỉ lưu một Candidate đã được User chọn. Không gửi toàn bộ Candidate list nếu User chỉ chọn một Candidate.

**Input body [SAMPLE]**

```json
{
  "analysis_session_id": "[SAMPLE] analysis-01",
  "candidate_id": "[SAMPLE] candidate-02",
  "title": "[SAMPLE] 国民健康保険料を支払う",
  "action": "[SAMPLE] 納付書を確認して支払う",
  "category": "保険",
  "importance": "未判定",
  "due_at": null,
  "amount": null,
  "payment": {
    "billing_month": "[SAMPLE] 2026-10",
    "issued_at": null,
    "payment_state": "unpaid"
  },
  "invoice_image_requested": true
}
```

**Rule**

- Chỉ save khi User nhấn Save trong `MOD-TODO-001`.
- `candidate_id` phải thuộc analysis session của User hiện tại.
- `due_at` và `amount` có thể null/unknown; không tự suy luận.
- Có `Idempotency-Key` để Retry mạng không tạo ToDo trùng.
- Lưu ToDo thành công không phụ thuộc việc invoice image lưu thành công.
- Nếu `invoice_image_requested=true`, response đánh dấu `invoice_image_status: required` để app tiếp tục upload từ detail.

**Output**: `201 Created`, trả `todo_id`, `status`, `invoice_image_status` và `saved_at`.

#### API-TODO-002 - List ToDo

`GET /api/v1/todos?view=all&sort=due_at_asc&page=1&per_page=20`

| Query | Giá trị |
|---|---|
| `view` | `all`, `overdue`, `due_soon`, `completed`; default `all`. |
| `sort` | `due_at_asc`, `importance_desc`, `created_at_desc`; default `due_at_asc`. |
| `page`, `per_page` | Default `page=1`, `per_page=20`; cho phép tối đa `per_page=20`. |

Candidate chưa lưu không được trả về.

#### API-TODO-003/004 - Detail và Update

- `GET /api/v1/todos/{todo_id}`: lấy detail.
- `PATCH /api/v1/todos/{todo_id}`: sửa `title`, `action`, `due_at`, `amount`, `importance`, `payment`.

API phải kiểm tra ownership và validation. `PATCH` không cho sửa `user_id`, `created_at`, `source_analysis_session_id`.

#### API-TODO-005 - Complete

`POST /api/v1/todos/{todo_id}/complete`

Ghi `paid_at` hoặc `completed_at` theo hành động User chọn, đổi trạng thái ToDo và dừng notification chưa gửi. Không được trả text thể hiện ngân hàng đã xác nhận.

#### API-TODO-006 - Delete

`DELETE /api/v1/todos/{todo_id}`

Chỉ xóa sau Confirm ở UI. Khi User xóa ToDo, invoice image liên quan cũng được xóa; khi xóa Account, toàn bộ ToDo và invoice image của User bị đưa vào cùng deletion job. Không giữ public copy để phục hồi.

### 6.6 Invoice image

#### API-IMG-001 - Save or retry invoice image

`POST /api/v1/todos/{todo_id}/invoice-image`

**Content-Type**: `multipart/form-data`

| Field | Required | Nội dung |
|---|---:|---|
| `file` | Yes | Invoice image do User chủ động chọn lưu. |
| `client_upload_id` | Yes | Chống upload trùng khi Retry. |

**Rule**

- API chỉ được gọi sau khi ToDo đã tồn tại.
- UI chỉ đặt nút Retry ở `MOD-TODO-001`; Dashboard không gọi Retry image.
- Lỗi image không rollback ToDo đã lưu.
- Thành công: `invoice_image_status: saved`.
- Lỗi: `invoice_image_status: failed`, trả error có thể Retry từ detail.
- Storage: `DESIGN DECISION` dùng private bucket của Supabase Storage để đồng bộ với PostgreSQL hiện tại.
- Laravel dùng service credential ở backend; Mobile chỉ nhận signed URL ngắn hạn khi cần xem ảnh.
- Không dùng public bucket và không đặt URL vĩnh viễn vào Dashboard response.
- File size/MIME đã giới hạn ở phần Gemini upload; retention invoice image là 30 ngày sau khi ToDo bị xóa, trừ khi Data Design yêu cầu ngắn hơn.

### 6.7 Profile, Notification và Account deletion

#### API-PROFILE-001/002

- `GET /api/v1/me`: lấy email và thông tin Profile tối thiểu.
- `PATCH /api/v1/me`: sửa các field được phép; không cho sửa ID hệ thống.

#### API-NOTIF-001/002

- `GET /api/v1/me/notification-settings`
- `PATCH /api/v1/me/notification-settings`

OS Permission là trạng thái của thiết bị, không được coi là một quyền backend tuyệt đối. App phải xin Notification Permission sau lần ToDo save đầu tiên nhưng không block việc dùng ToDo nếu User từ chối.

Notification backend dùng Japan timezone, nhắc trước 3 ngày và 1 ngày. Laravel Scheduler chạy mỗi ngày, tạo notification job từ ToDo có `due_at` hợp lệ; ToDo `completed` hoặc `due_at = null` không tạo notification.

`app_notification_enabled` được lưu ở backend. OS Permission vẫn do Mobile quản lý. Kênh push cụ thể là cấu hình triển khai, nhưng API contract không thay đổi.

#### API-ACCOUNT-001 - Delete Account

`DELETE /api/v1/me`

Chỉ gọi sau Confirm trong `MOD-AUTH-001`. Success phải revoke Session và đưa User về Login. Delete Error không được hiển thị như Success.

Chi tiết xóa ngay, backup, log retention và cascade phải chờ `KRL-DATA-001`.

## 7. API và Screen/Flow mapping

| Screen / Flow | API chính | Khi nào gọi | Kết quả UI |
|---|---|---|---|
| App launch | `API-AUTH-003` | Mỗi lần mở app | Home hoặc Login |
| Register | `API-AUTH-001` | Submit Form hợp lệ | Home hoặc field error |
| Login | `API-AUTH-002` | Submit Login | Home hoặc Form Error |
| Dashboard | `API-HOME-001` | Vào Home / Pull refresh | Summary, ToDo preview, Payment |
| Payment expand | `API-HOME-002` | User mở rộng khu vực Payment | Nhiều record riêng biệt |
| Review → AI | `API-DOC-001` | Quality hợp lệ + language đã chọn | AI Analyzing |
| AI quota | `API-AI-QUOTA-001` | Mở Review hoặc trước khi gửi | Used/Remaining/Reset time |
| AI result | `API-DOC-002` | Poll/refresh kết quả | Result, Error, Retry |
| AI Retry | `API-DOC-003` | Error lần đầu | Result hoặc Review required |
| Rời AI trước Save | `API-DOC-004` | User Confirm | Xóa transient, quay lại Screen trước |
| Candidate Save | `API-TODO-001` | User xác nhận từng Candidate | Saved hoặc Save Error |
| ToDo list | `API-TODO-002` | Mở list / filter / sort | List, Empty, Error |
| ToDo detail | `API-TODO-003/004/005/006` | Mở, sửa, complete, delete | Detail state phù hợp |
| Invoice image | `API-IMG-001` | User bật Save image hoặc Retry | Saved / Failed + Retry |
| Profile | `API-PROFILE-001/002` | Mở hoặc Save setting | Profile success/error |
| Notification | `API-NOTIF-001/002` | Đọc hoặc đổi App setting | Permission/settings state |
| Account delete | `API-ACCOUNT-001` | Confirm Delete | Login hoặc Delete Error |

## 8. Security・Privacy・Retry

### 8.1 Quy tắc privacy

- Không ghi raw password, access token, ảnh gốc hoặc prompt nhạy cảm vào application log.
- Mobile lưu access token bằng secure storage của thiết bị; không dùng AsyncStorage thường cho token.
- Không lưu AI result thành dữ liệu lâu dài chỉ vì User đã xem màn hình.
- Chỉ Candidate được User chọn và Save mới trở thành ToDo.
- Invoice image chỉ lưu khi User bật lựa chọn lưu.
- `analysis_session_id` và `candidate_id` phải kiểm tra ownership.
- Response không trả dữ liệu của User khác.
- Gemini API key, Supabase service credential và secret của backend chỉ nằm trong secret/env của server.
- Development không dùng dữ liệu PII thật; production chỉ bật sau privacy gate ở mục 6.4.4.
- Privacy Review trước `API-DOC-001` là gate UX/contract đề xuất; owner check, private storage và purge vẫn bắt buộc. Detector, masking và block scope còn `TBD` trong `KRL-SEC-001`.

### 8.2 Ranh giới transaction

```text
Candidate chưa lưu
      |
      | POST /todos - User Confirm
      v
ToDo đã lưu
      |
      | POST /todos/{id}/invoice-image - optional
      v
Invoice image saved / failed
```

Nếu bước image thất bại, giữ ToDo đã lưu và cho Retry tại detail. Không rollback ToDo để tránh User mất thông tin đã xác nhận.

### 8.3 Retry và idempotency

| Tác vụ | Retry | Idempotency |
|---|---|---|
| Login | User bấm Retry khi network error | Không bắt buộc |
| AI analysis | Tối đa một lần trong cùng Batch | Bắt buộc |
| Candidate save | Retry network an toàn | Bắt buộc |
| Invoice image | Retry từ ToDo detail | Bắt buộc |
| Delete Account | Không tự Retry vô hạn | Nên dùng request ID |

## 9. Quyết định đã hoàn thành và phần cần xác minh

Các điểm sau đã được quyết định ở cấp API contract: Backend-only Gemini access, quota 5 lần/ngày/User, Retry tính quota, max 10 pages, async analysis, Adapter cho provider, không dùng PII thật ở Free Tier, ToDo save tách khỏi invoice image save, private storage và Notification Scheduler theo Japan time.

Phần còn lại không phải là khoảng trống thiết kế; đó là việc xác minh hoặc triển khai ở phase tiếp theo:

| No. | Nội dung cần làm | Loại | Nơi xử lý |
|---:|---|---|---|
| 1 | Chọn `GEMINI_MODEL_ID` sau benchmark chất lượng, latency và usage | External verification | `KRL-AI-001` / Test |
| 2 | Kiểm tra Free Tier quota, data-use và retention hiện hành của Gemini | External verification | AI/Privacy review trước school test |
| 3 | Chuyển logical resource thành entity, constraint và index PostgreSQL | Implementation design | `KRL-DATA-001`, `KRL-TD-001` |
| 4 | Tạo counter quota, usage aggregate, queue job và purge job | Implementation design | Data/Architecture |
| 5 | Chốt push transport và secret rotation của môi trường chạy | Deployment setting | `KRL-ADR-001` / Operation |
| 6 | Viết test cho quota, AI error, privacy gate, idempotency và partial success | Verification | `KRL-TS-001` |
| 7 | Kiểm tra wording tiếng Nhật/Vietnamese của các error message | UX/content review | Basic Design / Test |

## 10. Checklist review

- [ ] Mỗi Screen/Flow chính có API tương ứng.
- [ ] Mỗi API có Method, Path, Auth, Input, Output và Error.
- [ ] Candidate chưa được User xác nhận không bị lưu thành ToDo.
- [ ] AI Retry lần hai giữ ảnh tạm để quay lại Review và không cho Retry lần ba.
- [ ] `保存せずに戻りますか` gọi purge transient data sau khi User Confirm.
- [ ] ToDo save và invoice image save là hai bước có thể phục hồi riêng.
- [ ] Invoice image Retry chỉ xuất hiện ở ToDo detail.
- [ ] Payment record cùng tháng/cùng loại không bị API gộp thành một record.
- [ ] `due_at`, `amount`, `classification` chưa xác định không bị API tự suy luận.
- [ ] Session expired không khôi phục ảnh hoặc AI result chưa lưu.
- [ ] API không trả dữ liệu khác User và không ghi secret vào log.
- [ ] Gemini API key chỉ nằm ở backend; Mobile không gọi provider trực tiếp.
- [ ] Quota 5 lần/ngày/User được kiểm tra ở backend và Retry được tính lượt.
- [ ] Có global kill switch để tắt AI khi provider/budget/privacy có vấn đề.
- [ ] Development dùng mock hoặc tài liệu anonymized; chưa bật PII thật ở Free Tier.
- [ ] Các mục xác minh còn lại đã được chuyển sang Data/AI/Architecture/Test document phù hợp.

## 11. 改訂履歴

| 0.3 | 2026/11/06 | Bổ sung Privacy Review status, Backend revalidation và rejection trước Provider; detector/masking/block vẫn `PROPOSED/TBD`. |

| Version | Date | Nội dung |
|---|---|---|
| 0.1 | 2026/10/30 | Bản thảo API contract dựa trên Function List, Screen Flow và Screen Layout; tách rõ CONFIRMED, PROPOSED và TBD. |
| 0.2 | 2026/10/30 | Hoàn thành quyết định API/Gemini: Backend-only, quota 5 lần/ngày/User, retry/cost/privacy control, adapter provider, async analysis và partial save cho invoice image. |
