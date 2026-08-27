using Microsoft.AspNetCore.SignalR;

namespace Labb3AFI.Hubs;

public class ChatHub : Hub
{
    public async Task SendMessage(string user, string role, string message)
    {
        ValidateInput(user, message);

        await Clients.All.SendAsync(
            "ReceiveMessage",
            user.Trim(),
            role,
            message.Trim(),
            DateTimeOffset.UtcNow
        );
    }

    public async Task SendAnnouncement(
    string user,
    string role,
    string message)
    {
        ValidateInput(user, message);

        if (!string.Equals(
                role,
                "Teacher",
                StringComparison.OrdinalIgnoreCase))
        {
            throw new HubException(
                "Endast lärare får publicera anslag."
            );
        }

        await Clients.All.SendAsync(
            "ReceiveAnnouncement",
            user.Trim(),
            message.Trim(),
            DateTimeOffset.UtcNow
        );
    }

    private static void ValidateInput(string user, string message)
    {
        if (string.IsNullOrWhiteSpace(user))
        {
            throw new HubException("Användarnamn måste anges.");
        }

        if (string.IsNullOrWhiteSpace(message))
        {
            throw new HubException("Meddelandet får inte vara tomt.");
        }
    }
}