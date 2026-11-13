<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

final class AnalysisPage extends Model
{
    use HasFactory;

    public $incrementing = false;
    public $timestamps = false;
    protected $keyType = 'string';
    protected $fillable = ['id', 'analysis_session_id', 'page_no', 'temporary_object_key', 'content_type', 'byte_size', 'quality_status', 'expires_at', 'created_at'];
    protected function casts(): array { return ['expires_at' => 'datetime', 'created_at' => 'datetime', 'page_no' => 'integer', 'byte_size' => 'integer']; }
    public function session(): BelongsTo { return $this->belongsTo(AnalysisSession::class, 'analysis_session_id'); }
}
