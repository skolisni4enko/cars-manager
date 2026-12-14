<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('dealers', function (Blueprint $table): void {
            $table->id();
            $table->string('name', 255);
            $table->string('city', 100);
            $table->string('country', 100);
            $table->unsignedInteger('employees_count')->default(0);
            $table->timestamps();

            $table->index(['country', 'city']);
            $table->index('employees_count');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('dealers');
    }
};
