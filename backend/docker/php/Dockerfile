FROM php:8.4-cli-bookworm

RUN apt-get update \
    && apt-get install -y --no-install-recommends git unzip libonig-dev libpq-dev libsqlite3-dev libzip-dev \
    && docker-php-ext-install bcmath mbstring pdo_pgsql pdo_sqlite zip \
    && printf '%s\n' \
        'opcache.enable_cli=1' \
        'opcache.validate_timestamps=0' \
        'realpath_cache_size=4096K' \
        'realpath_cache_ttl=600' \
        > /usr/local/etc/php/conf.d/zz-kuralife-local.ini \
    && rm -rf /var/lib/apt/lists/*

COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

WORKDIR /var/www/html

CMD ["sh", "-lc", "exec php artisan serve --no-reload --host=0.0.0.0 --port=8000"]
