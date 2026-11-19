<?php

use App\Http\Controllers\Api\V1\HealthController;
use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\ProfileController;
use App\Http\Controllers\Api\V1\TodoController;
use App\Http\Controllers\Api\V1\PaymentRecordController;
use App\Http\Controllers\Api\V1\PaymentScheduleController;
use App\Http\Controllers\Api\V1\DashboardController;
use App\Http\Controllers\Api\V1\TaskPlanController;
use App\Http\Controllers\Api\V1\AnalysisSessionController;
use App\Http\Controllers\Api\V1\NotificationSettingsController;
use App\Http\Controllers\Api\V1\DeviceController;
use App\Http\Middleware\ApiAuthenticate;
use App\Http\Middleware\LoginRateLimit;
use App\Http\Middleware\RequestId;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->middleware(RequestId::class)->group(function (): void {
    Route::get('/health', HealthController::class)->name('api.v1.health');

    Route::prefix('auth')->group(function (): void {
        Route::post('/register', [AuthController::class, 'register'])->name('api.v1.auth.register');
        Route::post('/login', [AuthController::class, 'login'])
            ->middleware(LoginRateLimit::class)
            ->name('api.v1.auth.login');

        Route::middleware(ApiAuthenticate::class)->group(function (): void {
            Route::get('/session', [AuthController::class, 'session'])->name('api.v1.auth.session');
            Route::post('/logout', [AuthController::class, 'logout'])->name('api.v1.auth.logout');
        });
    });

    Route::middleware(ApiAuthenticate::class)->group(function (): void {
        Route::get('/me', [ProfileController::class, 'show'])->name('api.v1.profile.show');
        Route::patch('/me', [ProfileController::class, 'update'])->name('api.v1.profile.update');
        Route::get('/me/notification-settings', [NotificationSettingsController::class, 'show'])->name('api.v1.notification-settings.show');
        Route::patch('/me/notification-settings', [NotificationSettingsController::class, 'update'])->name('api.v1.notification-settings.update');
        Route::post('/me/devices', [DeviceController::class, 'store'])->name('api.v1.devices.store');
        Route::delete('/me/devices', [DeviceController::class, 'destroy'])->name('api.v1.devices.destroy');
        Route::delete('/me/devices/{id}', [DeviceController::class, 'destroy'])->whereNumber('id')->name('api.v1.devices.destroy.id');

        Route::get('/dashboard', [DashboardController::class, 'show'])->name('api.v1.dashboard.show');
        Route::get('/dashboard/payments', [DashboardController::class, 'payments'])->name('api.v1.dashboard.payments');

        Route::get('/todos', [TodoController::class, 'index'])->name('api.v1.todos.index');
        Route::post('/todos', [TodoController::class, 'store'])->name('api.v1.todos.store');
        Route::get('/todos/{id}', [TodoController::class, 'show'])->whereNumber('id')->name('api.v1.todos.show');
        Route::patch('/todos/{id}', [TodoController::class, 'update'])->whereNumber('id')->name('api.v1.todos.update');
        Route::post('/todos/{id}/complete', [TodoController::class, 'complete'])->whereNumber('id')->name('api.v1.todos.complete');
        Route::delete('/todos/{id}', [TodoController::class, 'destroy'])->whereNumber('id')->name('api.v1.todos.destroy');

        Route::post('/task-plans', [TaskPlanController::class, 'store'])->name('api.v1.task-plans.store');
        Route::get('/task-plans/{id}', [TaskPlanController::class, 'show'])->whereNumber('id')->name('api.v1.task-plans.show');

        Route::post('/analysis-sessions', [AnalysisSessionController::class, 'store'])->name('api.v1.analysis-sessions.store');
        Route::get('/analysis-sessions/{id}', [AnalysisSessionController::class, 'show'])->name('api.v1.analysis-sessions.show');
        Route::post('/analysis-sessions/{id}/retry', [AnalysisSessionController::class, 'retry'])->name('api.v1.analysis-sessions.retry');
        Route::delete('/analysis-sessions/{id}', [AnalysisSessionController::class, 'destroy'])->name('api.v1.analysis-sessions.destroy');

        Route::get('/payment-records', [PaymentRecordController::class, 'index'])->name('api.v1.payment-records.index');
        Route::post('/payment-records', [PaymentRecordController::class, 'store'])->name('api.v1.payment-records.store');
        Route::get('/payment-records/{id}', [PaymentRecordController::class, 'show'])->whereNumber('id')->name('api.v1.payment-records.show');
        Route::patch('/payment-records/{id}', [PaymentRecordController::class, 'update'])->whereNumber('id')->name('api.v1.payment-records.update');
        Route::delete('/payment-records/{id}', [PaymentRecordController::class, 'destroy'])->whereNumber('id')->name('api.v1.payment-records.destroy');

        Route::get('/payment-schedules', [PaymentScheduleController::class, 'index'])->name('api.v1.payment-schedules.index');
        Route::post('/payment-schedules', [PaymentScheduleController::class, 'store'])->name('api.v1.payment-schedules.store');
        Route::get('/payment-schedules/{id}', [PaymentScheduleController::class, 'show'])->whereNumber('id')->name('api.v1.payment-schedules.show');
        Route::patch('/payment-schedules/{id}', [PaymentScheduleController::class, 'update'])->whereNumber('id')->name('api.v1.payment-schedules.update');
        Route::delete('/payment-schedules/{id}', [PaymentScheduleController::class, 'destroy'])->whereNumber('id')->name('api.v1.payment-schedules.destroy');
    });
});
