namespace ForestChain.Api.Models;

public class AnalisisIA
{
    public string EspecieComun { get; set; } = "";
    public string EspecieCientifica { get; set; } = "";
    public int Confianza { get; set; }
    public string? Cites { get; set; }
    public string EstadoArbol { get; set; } = "";
    public bool CoincideConDeclarada { get; set; }
    public string Nota { get; set; } = "";
}

public class AnalisisResponse
{
    public bool Success { get; set; }
    public AnalisisIA? Analisis { get; set; }
    public string Timestamp { get; set; } = "";
}

public class LoteRegistroRequest
{
    public string EspecieDeclarada { get; set; } = "";
    public string EspecieDetectada { get; set; } = "";
    public int ConfianzaIA { get; set; }
    public string? Cites { get; set; }
    public string EstadoArbol { get; set; } = "";
    public double VolumenM3 { get; set; }
    public string GuiaOsinfor { get; set; } = "";
    public string Concesion { get; set; } = "";
    public double Latitud { get; set; }
    public double Longitud { get; set; }
    public string ProductorNombre { get; set; } = "Productor ForestChain";
    public string? BaseUrl { get; set; }
}

public class CadenaCustodiaItem
{
    public string Paso { get; set; } = "";
    public string Timestamp { get; set; } = "";
    public string Actor { get; set; } = "";
    public string? Tx { get; set; }
}

public class Lote
{
    public string LoteId { get; set; } = "";
    public string TxHash { get; set; } = "";
    public string Bloque { get; set; } = "";
    public string Timestamp { get; set; } = "";
    public string EspecieDeclarada { get; set; } = "";
    public string EspecieDetectada { get; set; } = "";
    public int ConfianzaIA { get; set; }
    public string? Cites { get; set; }
    public string EstadoArbol { get; set; } = "";
    public double VolumenM3 { get; set; }
    public string GuiaOsinfor { get; set; } = "";
    public string Concesion { get; set; } = "";
    public double Latitud { get; set; }
    public double Longitud { get; set; }
    public string QrUrl { get; set; } = "";
    public string ProductorNombre { get; set; } = "";
    public int Escaneos { get; set; }
    public List<CadenaCustodiaItem> CadenaCustodia { get; set; } = new();
}

public class RegistroResponse
{
    public bool Success { get; set; }
    public string LoteId { get; set; } = "";
    public string TxHash { get; set; } = "";
    public string Bloque { get; set; } = "";
    public string Timestamp { get; set; } = "";
    public string QrUrl { get; set; } = "";
}

public class EscaneoItem
{
    public string Timestamp { get; set; } = "";
    public string Pais { get; set; } = "";
    public string Ciudad { get; set; } = "";
}

public class EstadisticasResponse
{
    public bool Success { get; set; }
    public string LoteId { get; set; } = "";
    public int TotalEscaneos { get; set; }
    public Dictionary<string, int> Paises { get; set; } = new();
    public List<EscaneoItem> UltimosEscaneos { get; set; } = new();
}
