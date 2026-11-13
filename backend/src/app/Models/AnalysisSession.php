<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

final class AnalysisSession extends Model
{
    use HasFactory;

    public $incrementing = false;
    protected $keyType = 'string';
    protected $fillable = [
        'id', 'user_id', 'status', 'privacy_review_status', 'redaction_applied',
        'explanation_language', 'client_batch_id', 'retry_count', 'page_count',
        'result_json', 'last_error_code', 'expires_at',
    ];

    protected function casts(): array
    {
        return ['redaction_applied' => 'boolean', 'result_json' => 'array', 'expires_at' => 'datetime', 'retry_count' => 'integer', 'page_count' => 'integer'];
    }

    public function user(): BelongsTo { return $this->belongsTo(User::class); }
    public function pages(): HasMany { return $this->hasMany(AnalysisPage::class); }
    public function candidates(): HasMany { return $this->hasMany(AnalysisCandidate::class); }
}
