using System.Security.Cryptography;
using System.Text;
using ForestChain.Api.Models;

namespace ForestChain.Api.Services;

public class LoteService
{
    private static readonly Dictionary<string, Lote> _lotes = new();
    private static readonly Dictionary<string, List<EscaneoItem>> _escaneos = new();
    private static int _contador = 0;

    public RegistroResponse RegistrarLote(LoteRegistroRequest req)
    {
        _contador++;
        var loteId = $"FC-{DateTime.Now.Year}-{_contador:D3}";
        var datosHash = $"{loteId}{req.EspecieDeclarada}{req.Latitud}{req.Longitud}{DateTime.Now:O}";
        var txHash = "0x" + Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(datosHash))).ToLower().Substring(0, 40);
        var bloque = $"#{18542000 + _contador}";
        var timestamp = DateTime.Now.ToString("O");
        var qrUrl = $"{req.BaseUrl ?? "http://localhost:4200"}/verificar/{loteId}";

        var lote = new Lote
        {
            LoteId = loteId,
            TxHash = txHash,
            Bloque = bloque,
            Timestamp = timestamp,
            EspecieDeclarada = req.EspecieDeclarada,
            EspecieDetectada = req.EspecieDetectada,
            ConfianzaIA = req.ConfianzaIA,
            Cites = req.Cites,
            EstadoArbol = req.EstadoArbol,
            VolumenM3 = req.VolumenM3,
            GuiaOsinfor = req.GuiaOsinfor,
            Concesion = req.Concesion,
            Latitud = req.Latitud,
            Longitud = req.Longitud,
            QrUrl = qrUrl,
            ProductorNombre = req.ProductorNombre,
            Escaneos = 0,
            CadenaCustodia = new List<CadenaCustodiaItem>
            {
                new() { Paso = "Registro árbol en pie", Timestamp = timestamp, Actor = req.ProductorNombre, Tx = txHash },
                new() { Paso = "Verificación IA (Claude Vision)", Timestamp = timestamp, Actor = $"IA · {req.EspecieDetectada} · {req.ConfianzaIA}%", Tx = "auto" }
            }
        };

        _lotes[loteId] = lote;
        _escaneos[loteId] = new List<EscaneoItem>();
        return new RegistroResponse { Success = true, LoteId = loteId, TxHash = txHash, Bloque = bloque, Timestamp = timestamp, QrUrl = qrUrl };
    }

    public Lote? ObtenerLote(string loteId)
    {
        if (_lotes.TryGetValue(loteId, out var lote))
        {
            lote.Escaneos = _escaneos.TryGetValue(loteId, out var esc) ? esc.Count : 0;
            return lote;
        }

        // Lote demo REAL — Árbol 3403 CCNN Bélgica
        return new Lote
        {
            LoteId = loteId,
            TxHash = "0x86ef50f3caf58990909e450da5391c8c12aed61be178abc058cd6a6828f372af",
            Bloque = "#18,542,201",
            Timestamp = "2026-06-14T08:42:00",
            EspecieDeclarada = "Shihuahuaco",
            EspecieDetectada = "Shihuahuaco (Dipteryx ferrea)",
            ConfianzaIA = 94,
            Cites = null,
            EstadoArbol = "sano",
            VolumenM3 = 18.534,
            GuiaOsinfor = "017-0002018",
            Concesion = "PC3 · Plan 77855 · CCNN Bélgica",
            Latitud = -10.9234,
            Longitud = -69.0891,
            QrUrl = $"http://localhost:4200/verificar/{loteId}",
            ProductorNombre = "Antonio López Cuchitineri · Árbol 3403",
            Escaneos = 47,
            CadenaCustodia = new List<CadenaCustodiaItem>
            {
                new() { Paso = "Registro árbol en pie", Timestamp = "2026-06-14T08:42:00", Actor = "Antonio López Cuchitineri · CCNN Bélgica", Tx = "0x86ef50f3caf58990909e450da5391c8c12aed61be178abc058cd6a6828f372af" },
                new() { Paso = "Verificación IA (Claude Vision)", Timestamp = "2026-06-14T08:43:00", Actor = "IA · Shihuahuaco · 94%", Tx = "auto" },
                new() { Paso = "Puesto Control 1 — Salida bosque", Timestamp = "2026-06-14T11:15:00", Actor = "Inspector J. Muro · OSINFOR · Iñapari", Tx = "0x330eb386569e42fce08461498fdc1426c37511f1ad4013e60d0a2e6aa027e733" },
                new() { Paso = "Puesto Control 2 — Carretera Interoceánica", Timestamp = "2026-06-14T16:30:00", Actor = "Control ARFFS · GOREMAD · Pto. Maldonado", Tx = "0x5d979d1d886143a2fec18281f2535b3959aa87872e1bb50e39998e4d8590b8a5" },
                new() { Paso = "Recepción aserradero", Timestamp = "2026-06-14T17:45:00", Actor = "Agroindustria Forestal Santa Teresa E.I.R.L.", Tx = "0xe053ced1459c93dd6be95f74c90603680032d339ad17a78da7aaaa58f67a0766" }
            }
        };
    }

    public List<Lote> ListarLotes() => _lotes.Values.ToList();

    public int RegistrarEscaneo(string loteId, string pais, string ciudad)
    {
        if (!_escaneos.ContainsKey(loteId)) _escaneos[loteId] = new List<EscaneoItem>();
        _escaneos[loteId].Add(new EscaneoItem { Timestamp = DateTime.Now.ToString("O"), Pais = pais, Ciudad = ciudad });
        return _escaneos[loteId].Count;
    }

    public EstadisticasResponse ObtenerEstadisticas(string loteId)
    {
        var escaneos = _escaneos.TryGetValue(loteId, out var e) ? e : new List<EscaneoItem>();
        var paises = new Dictionary<string, int>();
        foreach (var esc in escaneos) paises[esc.Pais] = paises.GetValueOrDefault(esc.Pais, 0) + 1;
        return new EstadisticasResponse { Success = true, LoteId = loteId, TotalEscaneos = escaneos.Count, Paises = paises, UltimosEscaneos = escaneos.TakeLast(5).ToList() };
    }
}
