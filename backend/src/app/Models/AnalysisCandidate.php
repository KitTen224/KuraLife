<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

final class AnalysisCandidate extends Model
{
    use HasFactory;

    public $incrementing = false;
    protected $keyType = 'string';
    protected $fillable = ['id', 'analysis_session_id', 'candidate_key', 'role', 'parent_candidate_key', 'sort_order', 'title', 'action', 'important_note', 'category_code', 'importance_code', 'due_at', 'amount_minor', 'currency_code', 'billing_month', 'payment_detected', 'source_page_no', 'evidence', 'explanation', 'confidence', 'save_status', 'saved_todo_id'];
    protected function casts(): array { return ['due_at' => 'date:Y-m-d', 'amount_minor' => 'integer', 'payment_detected' => 'boolean', 'sort_order' => 'integer', 'source_page_no' => 'integer', 'confidence' => 'float']; }
    public function session(): BelongsTo { return $this->belongsTo(AnalysisSession::class, 'analysis_session_id'); }
}
