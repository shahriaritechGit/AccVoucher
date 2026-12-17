namespace VelocityLib.DTOs.Common;                          // Shared by the API (writes it) and the Web (reads it), so the contract can never drift

// Standard envelope: Success / Message / Data / Errors
public class ApiResponse<T>
{
    public bool Success { get; set; }                       // true when the call worked
    public string Message { get; set; } = string.Empty;     // User-friendly text (validation / failure reason)
    public T? Data { get; set; }                            // Payload
    public List<string> Errors { get; set; } = new();       // Optional detail list

    public static ApiResponse<T> SuccessResponse(T data, string message = "") =>
        new() { Success = true, Data = data, Message = message };

    public static ApiResponse<T> FailureResponse(string message, List<string>? errors = null) =>
        new() { Success = false, Message = message, Errors = errors ?? new() };
}
