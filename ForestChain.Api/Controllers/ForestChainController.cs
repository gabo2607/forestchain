using Microsoft.AspNetCore.Mvc;
using ForestChain.Api.Models;
using ForestChain.Api.Services;

namespace ForestChain.Api.Controllers;

[ApiController]
[Route("[controller]")]
public class ForestChainController : ControllerBase
{
    private readonly ClaudeVisionService _claudeService;
    private readonly LoteService _loteService;

    public ForestChainController(ClaudeVisionService claudeService, LoteService loteService)
    {
        _claudeService = claudeService;
        _loteService = loteService;
    }

    [HttpGet("/")]
    public IActionResult Root()
    {
        return Ok(new
        {
            app = "ForestChain API",
            version = "1.0.0",
            stack = ".NET 8 Web API",
            status = "ok"
        });
    }

    // POST /analizar-arbol
    [HttpPost("/analizar-arbol")]
    [RequestSizeLimit(10_000_000)]
    public async Task<IActionResult> AnalizarArbol(IFormFile foto, [FromForm] string especieDeclarada = "Cedro")
    {
        if (foto == null || foto.Length == 0)
            return BadRequest(new { success = false, error = "No se recibió ninguna foto" });

        using var ms = new MemoryStream();
        await foto.CopyToAsync(ms);
        var bytes = ms.ToArray();
        var mediaType = string.IsNullOrEmpty(foto.ContentType) ? "image/jpeg" : foto.ContentType;

        var analisis = await _claudeService.AnalizarArbolAsync(bytes, mediaType, especieDeclarada);

        return Ok(new AnalisisResponse
        {
            Success = true,
            Analisis = analisis,
            Timestamp = DateTime.Now.ToString("O")
        });
    }

    // POST /registrar-lote
    [HttpPost("/registrar-lote")]
    public IActionResult RegistrarLote([FromBody] LoteRegistroRequest req)
    {
        var resultado = _loteService.RegistrarLote(req);
        return Ok(resultado);
    }

    // GET /lote/{loteId}
    [HttpGet("/lote/{loteId}")]
    public IActionResult ObtenerLote(string loteId)
    {
        var lote = _loteService.ObtenerLote(loteId);
        return Ok(new { success = true, lote });
    }

    // POST /escaneo/{loteId}
    [HttpPost("/escaneo/{loteId}")]
    public IActionResult RegistrarEscaneo(string loteId, [FromQuery] string pais = "Desconocido", [FromQuery] string ciudad = "")
    {
        var total = _loteService.RegistrarEscaneo(loteId, pais, ciudad);
        return Ok(new { success = true, total_escaneos = total });
    }

    // GET /estadisticas/{loteId}
    [HttpGet("/estadisticas/{loteId}")]
    public IActionResult ObtenerEstadisticas(string loteId)
    {
        var stats = _loteService.ObtenerEstadisticas(loteId);
        return Ok(stats);
    }

    // GET /lotes
    [HttpGet("/lotes")]
    public IActionResult ListarLotes()
    {
        var lotes = _loteService.ListarLotes();
        return Ok(new { success = true, total = lotes.Count, lotes });
    }
}
