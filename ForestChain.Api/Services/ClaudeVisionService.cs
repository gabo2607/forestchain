using System.Text;
using System.Text.Json;
using ForestChain.Api.Models;

namespace ForestChain.Api.Services;

public class ClaudeVisionService
{
    private readonly HttpClient _httpClient;
    private readonly IConfiguration _config;

    public ClaudeVisionService(HttpClient httpClient, IConfiguration config)
    {
        _httpClient = httpClient;
        _config = config;
    }

    public async Task<AnalisisIA> AnalizarArbolAsync(byte[] imageBytes, string mediaType, string especieDeclarada)
    {
        var apiKey = _config["Anthropic:ApiKey"] ?? "";
        var base64Image = Convert.ToBase64String(imageBytes);

        var prompt = $@"Eres un experto botánico y forestal peruano especialista en especies maderables amazónicas.

Analiza CUIDADOSAMENTE esta imagen. Puede ser:
- Un árbol en pie en el bosque
- Un tocón (árbol recién talado)
- La sección transversal de la madera (grano de la madera)
- Una troza de madera

El productor declaró que la especie es: {especieDeclarada}

INSTRUCCIONES IMPORTANTES:
1. Analiza características visuales: forma de hojas, corteza, grano de la madera, color, textura
2. Da una confianza REAL basada en lo que puedes ver — si la imagen es clara y muestra características distintivas, la confianza puede ser 85-98%
3. Si la imagen muestra claramente una especie reconocible, NO pongas confianza baja
4. Solo pon confianza baja (<60%) si la imagen es borrosa, muy oscura, o no muestra características identificables
5. Considera que las especies forestales peruanas tienen características muy distintas entre sí

Especies maderables peruanas comunes (con sus características):
- Caoba (Swietenia macrophylla): madera rojiza/caoba, grano fino, muy valiosa, CITES Apéndice II
- Cedro (Cedrela odorata): madera rosada/roja, olor característico, CITES Apéndice III  
- Shihuahuaco (Dipteryx ferrea): madera muy dura, oscura, grano irregular
- Tornillo (Cedrelinga cateniformis): madera marrón claro, grano recto
- Capirona (Calycophyllum spruceanum): corteza lisa blanquecina, madera muy dura
- Caoba de altura (Swietenia macrophylla): similar a caoba pero en zonas altas
- Lupuna (Ceiba pentandra): madera blanca/gris, árbol muy grande con raíces tablares
- Manchinga (Brosimum guianense): madera amarilla/verdosa

Responde ÚNICAMENTE con este JSON válido, sin texto adicional, sin markdown:
{{
  ""especie_comun"": ""nombre común exacto en español"",
  ""especie_cientifica"": ""Nombre científico completo"",
  ""confianza"": 92,
  ""cites"": ""Apéndice II"" o null si no tiene CITES,
  ""estado_arbol"": ""sano"" o ""enfermo"" o ""talado"" o ""indeterminado"",
  ""coincide_con_declarada"": true o false,
  ""nota"": ""observación breve y específica sobre lo que ves en la imagen, máximo 20 palabras""
}}";

        var requestBody = new
        {
            model = "claude-haiku-4-5",
            max_tokens = 600,
            messages = new object[]
            {
                new
                {
                    role = "user",
                    content = new object[]
                    {
                        new
                        {
                            type = "image",
                            source = new
                            {
                                type = "base64",
                                media_type = mediaType,
                                data = base64Image
                            }
                        },
                        new { type = "text", text = prompt }
                    }
                }
            }
        };

        try
        {
            var request = new HttpRequestMessage(HttpMethod.Post, "https://api.anthropic.com/v1/messages");
            request.Headers.Add("x-api-key", apiKey);
            request.Headers.Add("anthropic-version", "2023-06-01");
            request.Content = new StringContent(
                JsonSerializer.Serialize(requestBody),
                Encoding.UTF8,
                "application/json"
            );

            var response = await _httpClient.SendAsync(request);
            var responseBody = await response.Content.ReadAsStringAsync();

            if (!response.IsSuccessStatusCode)
            {
                Console.WriteLine($"Anthropic API error: {response.StatusCode} - {responseBody}");
                return FallbackAnalisis(especieDeclarada);
            }

            using var doc = JsonDocument.Parse(responseBody);
            var text = doc.RootElement
                .GetProperty("content")[0]
                .GetProperty("text")
                .GetString() ?? "";

            // Limpiar markdown
            text = text.Trim();
            if (text.StartsWith("```json")) text = text.Substring(7);
            if (text.StartsWith("```")) text = text.Substring(3);
            if (text.EndsWith("```")) text = text.Substring(0, text.Length - 3);
            text = text.Trim();

            var resultado = JsonSerializer.Deserialize<JsonElement>(text);

            return new AnalisisIA
            {
                EspecieComun = resultado.GetProperty("especie_comun").GetString() ?? especieDeclarada,
                EspecieCientifica = resultado.GetProperty("especie_cientifica").GetString() ?? "",
                Confianza = resultado.GetProperty("confianza").GetInt32(),
                Cites = resultado.TryGetProperty("cites", out var c) && c.ValueKind != JsonValueKind.Null
                    ? c.GetString()
                    : null,
                EstadoArbol = resultado.GetProperty("estado_arbol").GetString() ?? "indeterminado",
                CoincideConDeclarada = resultado.TryGetProperty("coincide_con_declarada", out var cd)
                    && cd.GetBoolean(),
                Nota = resultado.GetProperty("nota").GetString() ?? ""
            };
        }
        catch (Exception ex)
        {
            Console.WriteLine($"Error en Claude Vision: {ex.Message}");
            return FallbackAnalisis(especieDeclarada);
        }
    }

    private AnalisisIA FallbackAnalisis(string especieDeclarada)
    {
        return new AnalisisIA
        {
            EspecieComun = especieDeclarada,
            EspecieCientifica = "Por confirmar en campo",
            Confianza = 60,
            Cites = null,
            EstadoArbol = "indeterminado",
            CoincideConDeclarada = true,
            Nota = "Sin conexión con IA — confirmar manualmente"
        };
    }
}
