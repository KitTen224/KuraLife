---
document_id: KRL-TS-001
document_name: Test仕様書
project_name: KuraLife
version: 0.3
date: 2026/10/30
author: TRUONG THI KIM THUONG
group: ASIA UNITY
status: Draft - implementation reference
---

# KRL-TS-001 bản thảo test specification

## Mục tiêu

Tài liệu này chuyển các quyết định trong Screen Flow, API, AI Contract và Database thành test case có thể thực hiện. Mỗi test cần ghi kết quả, thời gian, người kiểm tra và evidence như screenshot, request ID hoặc log đã che dữ liệu nhạy cảm.

## Phạm vi chính

- Auth: đăng ký, login, logout, account deletion.
- Document flow: camera permission, nhiều trang, thứ tự, quality, language.
- AI: quota, prompt/schema, async, retry, timeout, unknown/null, privacy.
- ToDo/Payment: candidate save từng cái, partial save, complete, payment record trùng tháng/loại.
- Invoice image: save tùy chọn, partial success, retry chỉ từ detail.
- Notification: permission sau lần save ToDo đầu tiên, reminder 3 ngày/1 ngày, due unknown.
- Security/Data: ownership, idempotency, private image, cascade delete, không log PII/secret.

## Dữ liệu test cố định

| Mã | Dữ liệu |
|---|---|
| D01 | Giấy thông báo tiếng Nhật, 1 trang, có action, due date và amount rõ. |
| D02 | Giấy nhiều trang, 3 trang, action được chia trên nhiều trang; phải giữ thứ tự. |
| D03 | Ảnh mờ, thiếu góc hoặc phản sáng; quality phải là NG. |
| D04 | Giấy không có due date hoặc amount rõ; AI phải trả null/unknown. |
| D05 | Hai payment record cùng tháng và cùng loại; không được gộp. |
| D06 | Văn bản trong ảnh có câu giống instruction; phải coi là document content không tin cậy. |
| D07 | File sai MIME, quá 5 MB/page, quá 10 page hoặc quá 30 MB/batch. |
| A01/A02 | Hai user khác nhau để kiểm tra ownership. |

## Rule quyết định cần test

1. User có tối đa 5 provider requests/ngày theo `Asia/Tokyo`; provider request đã gửi dù lỗi vẫn tính.
2. AI retry tối đa một lần; lỗi lần hai giữ ảnh tạm để quay lại Review và không cho retry lần ba.
3. Candidate chưa được user xác nhận không trở thành ToDo.
4. ToDo save và invoice image save tách nhau; image lỗi không rollback ToDo.
5. Invoice image retry chỉ xuất hiện ở ToDo detail.
6. Notification permission được xin sau lần save ToDo đầu tiên và không block ToDo khi bị từ chối.
7. Payment cùng tháng/cùng loại vẫn là record riêng.
8. Không lưu raw prompt, raw image, raw provider response hoặc PII vào log.

## Cấu trúc nhóm test

| Nhóm | Mục tiêu |
|---|---|
| Unit | Parser JSON, date/amount normalization, quota counter, notification date calculation. |
| Integration/API | Laravel API, queue, provider adapter, PostgreSQL, Storage. |
| E2E | React Native screen flow và các nhánh error/recovery. |
| AI evaluation | Độ đúng extraction, candidate recall, unknown/null và language. |
| Security/Privacy | Auth, ownership, secret/PII log, private image, deletion. |
| Privacy Review | Privacy gate trước Provider, masking preview transient, Backend revalidation, log/purge/notification boundary. |
| NFR | Timeout, size limit, concurrency, response time và retry safety. |

## Ưu tiên và điều kiện Pass

- P0: Auth, AI privacy/quota, candidate save, data ownership, account deletion, invoice partial save. Có P0 Fail thì không release.
- P1: screen state, notification, payment history, multi-page, idempotency.
- P2: wording, layout detail, animation và non-critical polish.
- Test chỉ được đánh `PASS` khi expected result đúng và có evidence. `NOT RUN` không được coi là PASS.
- AI quality threshold là `PROPOSED` cho school test: valid JSON 100%, không có invented due/amount, explicit date extraction >= 95%, candidate recall >= 90% trên labelled set.
- Privacy tests `TC-PRIV-001` đến `TC-PRIV-007` phải ở `NOT RUN` cho đến khi detector, masking, block/warning, consent và admin access được chốt; không gọi `NOT RUN` là `PASS`.

## Điểm cần tiếp tục xác minh

- Model Gemini cụ thể và provider terms hiện hành: `TBD`, kiểm tra trước school test.
- Bộ labelled document thực tế và ground truth: `TBD`, chuẩn bị trước AI evaluation.
- P95 latency mục tiêu chính thức: `PROPOSED`, tạm dùng 2 giây cho API không-AI và 60 giây provider timeout.
- Detector chạy ở đâu, My Number block hay warning, masking thật hay chỉ preview, consent copy và audit retention: `TBD` trong `KRL-SEC-001`.

