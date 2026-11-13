<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    |
    | This file is for storing the credentials for third party services such
    | as Resend, Postmark, AWS, and more. This file provides the de facto
    | location for this type of information, allowing packages to have
    | a conventional file to locate the various service credentials.
    |
    */

    'postmark' => [
        'key' => env('POSTMARK_API_KEY'),
    ],

    'resend' => [
        'key' => env('RESEND_API_KEY'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    'slack' => [
        'notifications' => [
            'bot_user_oauth_token' => env('SLACK_BOT_USER_OAUTH_TOKEN'),
            'channel' => env('SLACK_BOT_USER_DEFAULT_CHANNEL'),
        ],
    ],

    'gemini' => [
        'mode' => env('AI_MODE', 'mock'),
        'enabled' => (bool) env('AI_ENABLED', false),
        'api_key' => env('GEMINI_API_KEY'),
        'model_id' => env('GEMINI_MODEL_ID', 'gemini-3.8-flash'),
        'thinking_level' => env('GEMINI_THINKING_LEVEL', 'low'),
        'prompt_version' => env('AI_PROMPT_VERSION', 'kuralife-doc-v3'),
        'timeout_seconds' => (int) env('GEMINI_TIMEOUT_SECONDS', 60),
    ],

];
