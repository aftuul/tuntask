<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Symfony\Component\HttpFoundation\Response;

class HandleIdempotency
{
    /**
     * Menangani header Idempotency-Key untuk mencegah duplikasi mutasi saat retry/antrean offline.
     */
    public function handle(Request $request, Closure $next): Response
    {
        if (! in_array($request->method(), ['POST', 'PUT', 'PATCH', 'DELETE'], true)) {
            return $next($request);
        }

        $idempotencyKey = $request->header('Idempotency-Key');
        if (! $idempotencyKey) {
            return $next($request);
        }

        $userId = $request->user()?->id ?? 'guest';
        $cacheKey = 'idempotency:' . sha1($userId . '|' . $request->method() . '|' . $request->path() . '|' . $idempotencyKey);

        $cached = Cache::get($cacheKey);
        if (is_array($cached)) {
            return response($cached['body'], $cached['status'], [
                'Content-Type' => $cached['content_type'] ?? 'application/json',
                'X-Idempotency-Replayed' => 'true',
            ]);
        }

        $response = $next($request);

        if ($response->getStatusCode() >= 200 && $response->getStatusCode() < 300) {
            Cache::put($cacheKey, [
                'status' => $response->getStatusCode(),
                'content_type' => $response->headers->get('Content-Type', 'application/json'),
                'body' => $response->getContent(),
            ], now()->addHours(24));
        }

        return $response;
    }
}
