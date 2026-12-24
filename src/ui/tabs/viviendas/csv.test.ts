import { describe, expect, it } from "vitest";
import { VIVIENDAS_INICIALES } from "@/store/defaults";
import { csvToViviendas, parseCsv, viviendasToCsv } from "./csv";

describe("viviendas CSV", () => {
  it("round-trips every field", () => {
    const withRef = [...VIVIENDAS_INICIALES, { ...VIVIENDAS_INICIALES[0], id: "x", nombre: 'Dúplex "Sol"; vistas', valorReferencia: 180_500.5 }];
    const { viviendas, omitidas } = csvToViviendas(viviendasToCsv(withRef));
    expect(omitidas).toEqual([]);
    expect(viviendas).toEqual(withRef.map(({ id: _id, ...rest }) => ({ ...rest, valorReferencia: rest.valorReferencia })));
  });

  it("exports with a BOM and ; separator for Spanish Excel", () => {
    const csv = viviendasToCsv(VIVIENDAS_INICIALES);
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(csv.split("\r\n")[0]).toContain("nombre;precio");
  });

  it("imports legacy comma-separated files (v0.3 exports)", () => {
    const legacy = "nombre,precio,metrosUtiles,metrosConstruidos,barrioId,tipoVivienda,municipioRural,valorReferencia\nPiso,200000,72,85,garrido,segundaMano,false,";
    const { viviendas } = csvToViviendas(legacy);
    expect(viviendas).toHaveLength(1);
    expect(viviendas[0]).toMatchObject({ nombre: "Piso", precio: 200_000, metrosConstruidos: 85, barrioId: "garrido" });
  });

  it("accepts Spanish number formats, reports skipped rows and estimates missing útiles", () => {
    const csv = "nombre;precio;metrosConstruidos\nA;200.000;80\nB;;80\nC;150.000,50;100";
    const { viviendas, omitidas } = csvToViviendas(csv);
    expect(viviendas.map((v) => v.precio)).toEqual([200_000, 150_000.5]);
    expect(viviendas[0].metrosUtiles).toBe(68);
    expect(omitidas).toEqual([3]);
  });

  it("rejects files without the expected columns", () => {
    expect(csvToViviendas("foo,bar\n1,2").error).toBeDefined();
  });

  it("handles quoted newlines", () => {
    expect(parseCsv('a,b\n"line1\nline2",x')).toEqual([
      ["a", "b"],
      ["line1\nline2", "x"],
    ]);
  });
});
