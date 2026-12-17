using System.Text;                                          // Encoding, CodePagesEncodingProvider
using VelocityWeb.Services.Authentication;                  // UserAuthService
using VelocityWeb.Services.Extension;                       // ApiClientService
using VelocityWeb.Services.Helper;                          // ReportServices, UserAgentService

Encoding.RegisterProvider(CodePagesEncodingProvider.Instance);   // Needed by the report engine for Excel / Word output

var builder = WebApplication.CreateBuilder(args);           // Reads appsettings.json

builder.Services.AddRazorPages();                           // Razor Pages (the UI)
builder.Services.AddHttpContextAccessor();                  // Lets UserAgentService read the caller IP

// ApiClientService gets an HttpClient already pointing at the API
builder.Services.AddHttpClient<ApiClientService>(client =>
    client.BaseAddress = new Uri(builder.Configuration["AccVoucherApi:BaseUrl"]!));   // e.g. http://localhost:5100/ (keep the trailing slash)

builder.Services.AddScoped<UserAuthService>();              // Simulated logged-in user (appsettings -> Simulation)
builder.Services.AddScoped<UserAgentService>();             // "Print Source" footer text
builder.Services.AddScoped<ReportServices>();               // RDLC -> PDF / Excel / Word

var app = builder.Build();

app.UseStaticFiles();                                       // wwwroot (js, css, images)
app.UseRouting();
app.MapRazorPages();

app.Run();
