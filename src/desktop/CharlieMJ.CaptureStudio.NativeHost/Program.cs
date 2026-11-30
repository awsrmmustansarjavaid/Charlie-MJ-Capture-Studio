using System.Buffers.Binary;
using System.Text;
using System.Text.Json;

// Chrome Native Messaging frames each JSON message with a 32-bit
// little-endian byte length. This host is intentionally minimal and
// validates message size before allocating a payload buffer.
const int MaximumMessageBytes = 1024 * 1024;

while (true)
{
    byte[] lengthBuffer = new byte[4];
    int bytesRead = await ReadExactlyOrEofAsync(Console.OpenStandardInput(), lengthBuffer);

    if (bytesRead == 0)
    {
        break; // Chrome closed the native messaging connection.
    }

    int messageLength = BinaryPrimitives.ReadInt32LittleEndian(lengthBuffer);
    if (messageLength <= 0 || messageLength > MaximumMessageBytes)
    {
        break; // Reject invalid or unexpectedly large messages.
    }

    byte[] messageBuffer = new byte[messageLength];
    if (await ReadExactlyOrEofAsync(Console.OpenStandardInput(), messageBuffer) != messageLength)
    {
        break;
    }

    using JsonDocument request = JsonDocument.Parse(messageBuffer);
    string action = request.RootElement.TryGetProperty("action", out JsonElement actionElement)
        ? actionElement.GetString() ?? "unknown"
        : "unknown";

    // The first release acknowledges messages only. Capture commands will be
    // routed to the desktop app after the authenticated IPC layer is implemented.
    byte[] response = JsonSerializer.SerializeToUtf8Bytes(new
    {
        ok = false,
        action,
        error = "Desktop command routing is not implemented in this build."
    });

    byte[] responseLength = new byte[4];
    BinaryPrimitives.WriteInt32LittleEndian(responseLength, response.Length);

    Stream output = Console.OpenStandardOutput();
    await output.WriteAsync(responseLength);
    await output.WriteAsync(response);
    await output.FlushAsync();
}

static async Task<int> ReadExactlyOrEofAsync(Stream input, byte[] buffer)
{
    int total = 0;
    while (total < buffer.Length)
    {
        int read = await input.ReadAsync(buffer.AsMemory(total));
        if (read == 0)
        {
            return total;
        }

        total += read;
    }

    return total;
}
