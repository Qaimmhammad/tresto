<?php

namespace App\Services;

use Illuminate\Support\Facades\Storage;
use InvalidArgumentException;

class ObjectStorageService
{
    public function deleteByUrl(?string $url): bool
    {
        if (! $url) {
            return false;
        }

        $disk = config('filesystems.disks.s3');
        $parsed = parse_url($url);

        $expectedHost = parse_url($disk['endpoint'], PHP_URL_HOST);
        $bucket = $disk['bucket'];

        if (
            ($parsed['scheme'] ?? '') !== 'https' ||
            ($parsed['host'] ?? '') !== $expectedHost
        ) {
            throw new InvalidArgumentException('Invalid storage URL');
        }

        $path = ltrim(
            rawurldecode($parsed['path'] ?? ''),
            '/'
        );

        $prefix = $bucket.'/';

        if (! str_starts_with($path, $prefix)) {
            throw new InvalidArgumentException('Invalid bucket path');
        }

        $objectKey = substr($path, strlen($prefix));

        if (! str_starts_with($objectKey, 'images/')) {
            throw new InvalidArgumentException('Invalid object key');
        }

        return Storage::disk('s3')->delete($objectKey);
    }
}
