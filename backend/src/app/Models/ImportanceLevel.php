<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

final class ImportanceLevel extends Model
{
    public $incrementing = false;

    protected $primaryKey = 'code';

    protected $keyType = 'string';

    protected $guarded = [];
}
