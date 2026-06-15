using FarnaBooking.Application.Common.Interfaces;
using Microsoft.Extensions.Options;

namespace FarnaBooking.Infrastructure.Storage;

public class FileStorageOptions
{
    public string UploadDir { get; set; } = "uploads";
    public string PublicUrlPrefix { get; set; } = "/uploads";
}

/// <summary>
/// Локальное хранилище файлов. Для продакшна можно заменить на S3/GCS реализацию.
/// </summary>
public class LocalFileStorage : IFileStorage
{
    private readonly FileStorageOptions _options;

    public LocalFileStorage(IOptions<FileStorageOptions> options)
    {
        _options = options.Value;
        Directory.CreateDirectory(_options.UploadDir);
    }

    public async Task<string> SaveAsync(byte[] content, string fileName, string contentType, CancellationToken ct = default)
    {
        var ext = Path.GetExtension(fileName).ToLowerInvariant();
        var uniqueName = $"{DateTimeOffset.UtcNow.ToUnixTimeMilliseconds()}-{Guid.NewGuid():N}{ext}";
        var fullPath = Path.Combine(_options.UploadDir, uniqueName);

        await File.WriteAllBytesAsync(fullPath, content, ct);
        return $"{_options.PublicUrlPrefix.TrimEnd('/')}/{uniqueName}";
    }
}
