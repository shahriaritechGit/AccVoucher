using System.Text.Json;                                     // JsonSerializer
using VelocityLib.DTOs.Common;                              // ApiResponse<T>

namespace VelocityWeb.Services.Extension;

// Calls the AccVoucher API. Same method shape as the Velocity ApiClientService: GetAsync + query-params overload.
public class ApiClientService
{
    private static readonly JsonSerializerOptions JsonOptions = new() { PropertyNameCaseInsensitive = true };   // "success" == "Success"

    private readonly HttpClient _httpClient;                // Base address comes from appsettings -> AccVoucherApi:BaseUrl (see Program.cs)
    private readonly ILogger<ApiClientService> _logger;

    public ApiClientService(HttpClient httpClient, ILogger<ApiClientService> logger)
    {
        _httpClient = httpClient;
        _logger = logger;
    }

    // { comcod = "1001", vouno = "BC1" }  ->  "?comcod=1001&vouno=BC1"  (null / empty values are skipped)
    private static string BuildQuery(object? queryParams)
    {
        if (queryParams is null) return string.Empty;
        var pairs = queryParams.GetType().GetProperties()
            .Select(p => (p.Name, Value: p.GetValue(queryParams)?.ToString()))
            .Where(x => !string.IsNullOrEmpty(x.Value))
            .Select(x => $"{Uri.EscapeDataString(x.Name)}={Uri.EscapeDataString(x.Value!)}");
        var qs = string.Join("&", pairs);
        return qs.Length == 0 ? string.Empty : "?" + qs;
    }

    // GET endpoint
    public async Task<ApiResponse<T>> GetAsync<T>(string endpoint)
    {
        try
        {
            var response = await _httpClient.GetAsync(endpoint);
            var body = await response.Content.ReadAsStringAsync();

            if (!response.IsSuccessStatusCode)
                _logger.LogWarning("GET {Endpoint} → {Status}", endpoint, response.StatusCode);

            return JsonSerializer.Deserialize<ApiResponse<T>>(body, JsonOptions)
                   ?? ApiResponse<T>.FailureResponse("Empty response from the server.");
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "GET {Endpoint} threw", endpoint);
            return ApiResponse<T>.FailureResponse("An error occurred while fetching data.");   // API down, DB error (HTTP 500 has no JSON body), ...
        }
    }

    // GET endpoint with a query-params object
    public Task<ApiResponse<T>> GetAsync<T>(string endpoint, object? queryParams)
        => GetAsync<T>(endpoint + BuildQuery(queryParams));
}
