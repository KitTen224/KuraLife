---
document_id: KRL-ADR-001
document_name: Gemini API利用・開発方針
project_name: KuraLife
version: 0.1
date: 2026/10/30
author: TRUONG THI KIM THUONG
group: ASIA UNITY
status: Draft - implementation reference
---

# KRL-ADR-001 bản thảo

## Quyết định model

Chọn `gemini-3.8-flash` làm model MVP. Đây là stable Flash model, hỗ trợ image/PDF input và structured JSON output. Model `gemini-3.5-flash-lite` chỉ dùng làm phương án benchmark giảm chi phí nếu test đạt quality threshold.

## Quy tắc triển khai

- React Native không gọi Gemini trực tiếp.
- Laravel Backend giữ API key, quota và model config.
- `GEMINI_MODEL_ID=gemini-3.8-flash`.
- `GEMINI_THINKING_LEVEL=low` cho extraction để ưu tiên latency/cost.
- Mỗi User tối đa 5 provider requests/ngày theo Japan time.
- Development dùng mock/anonymized document.
- Free Tier không dùng với PII thật vì dữ liệu unpaid có thể được Google dùng để cải thiện sản phẩm.
- Production chỉ bật dữ liệu thật sau khi kiểm tra paid service, data-use, retention, cost và budget.

## Các giai đoạn

1. Hoàn thành design, mock API và test parser.
2. School test với tài liệu ẩn danh, quota 5/ngày và đo quality/latency/usage.
3. Chỉ cân nhắc public release sau khi có số liệu người dùng, chi phí và privacy review.

