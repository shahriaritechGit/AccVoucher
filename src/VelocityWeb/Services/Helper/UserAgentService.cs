using VelocityWeb.Services.Authentication;                  // UserAuthService

namespace VelocityWeb.Services.Helper;

public class UserAgentService
{
    private readonly IHttpContextAccessor _httpContextAccessor;   // Gives access to the current request
    private readonly UserAuthService _userAuthService;            // Gives user name / id

    public UserAgentService(IHttpContextAccessor httpContextAccessor, UserAuthService userAuthService)
    {
        _httpContextAccessor = httpContextAccessor;
        _userAuthService = userAuthService;
    }

    // Text printed bottom-left of every report, e.g. "Print Source: ::1, itech,1, 10-Dec-2026 05:57 PM"
    public string GetPrintSource()
    {
        var ip = _httpContextAccessor.HttpContext?.Connection.RemoteIpAddress?.ToString() ?? "unknown";   // Caller IP
        return $"Print Source: {ip}, {_userAuthService.GetUserName()},{_userAuthService.GetUserId()}, {DateTime.Now:dd-MMM-yyyy hh:mm tt}";
    }
}
