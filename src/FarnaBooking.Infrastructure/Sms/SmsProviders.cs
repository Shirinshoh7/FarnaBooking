using System.Security.Cryptography;
using System.Text;
using FarnaBooking.Application.Common.Interfaces;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace FarnaBooking.Infrastructure.Sms;

public class SmsOptions
{
    /// <summary>"mock" (по умолчанию) или "live".</summary>
    public string Mode { get; set; } = "mock";

    // OSON SMS credentials
    public string OsonLogin { get; set; } = string.Empty;
    public string OsonHash { get; set; } = string.Empty;
    public string OsonSenderAddr { get; set; } = "OsonSMS";
    public string OsonBaseUrl { get; set; } = "https://api.osonsms.com/sendsms_v1.php";
}

/// <summary>
/// Mock-провайдер: ничего не отправляет, просто логирует. Для разработки.
/// </summary>
public class MockSmsProvider : ISmsProvider
{
    private readonly ILogger<MockSmsProvider> _logger;

    public MockSmsProvider(ILogger<MockSmsProvider> logger) => _logger = logger;

    public Task<bool> SendAsync(string phone, string text, CancellationToken ct = default)
    {
        _logger.LogInformation("[MOCK SMS] To {Phone}: {Text}", phone, text);
        return Task.FromResult(true);
    }
}

/// <summary>
/// Реальный провайдер OSON SMS (osonsms.com).
/// API: GET https://api.osonsms.com/sendsms_v1.php?...&str_hash=sha256(txn_id+login+sender+phone+hash)
/// </summary>
public class OsonSmsProvider : ISmsProvider
{
    private readonly HttpClient _http;
    private readonly SmsOptions _options;
    private readonly ILogger<OsonSmsProvider> _logger;

    public OsonSmsProvider(HttpClient http, IOptions<SmsOptions> options, ILogger<OsonSmsProvider> logger)
    {
        _http = http;
        _options = options.Value;
        _logger = logger;
    }

    public async Task<bool> SendAsync(string phone, string text, CancellationToken ct = default)
    {
        try
        {
            var txnId = Guid.NewGuid().ToString("N");
            var senderAddr = _options.OsonSenderAddr;
            var login = _options.OsonLogin;
            var hashKey = _options.OsonHash;

            // OSON требует SHA256 от txnId + login + sender + phone + hashKey
            var hashInput = $"{txnId};{login};{senderAddr};{phone};{hashKey}";
            var strHash = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(hashInput))).ToLowerInvariant();

            var url = $"{_options.OsonBaseUrl}?login={Uri.EscapeDataString(login)}" +
                      $"&from={Uri.EscapeDataString(senderAddr)}" +
                      $"&phone_number={Uri.EscapeDataString(phone)}" +
                      $"&msg={Uri.EscapeDataString(text)}" +
                      $"&str_hash={strHash}" +
                      $"&txn_id={txnId}";

            var response = await _http.GetAsync(url, ct);
            response.EnsureSuccessStatusCode();
            return true;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to send SMS via OSON to {Phone}", phone);
            return false;
        }
    }
}
