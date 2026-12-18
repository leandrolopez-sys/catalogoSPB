import React, { useEffect, useState } from 'react';
import { supabase } from './supabaseClient';

export default function App() {
  const [productos, setProductos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [filtro, setFiltro] = useState('todos');
  const [cargando, setCargando] = useState(true);
  const [mostrarForm, setMostrarForm] = useState(false);

  // Estados del formulario
  const [nombre, setNombre] = useState('');
  const [categoriaId, setCategoriaId] = useState('');
  const [precio, setPrecio] = useState('');
  const [tipoUniforme, setTipoUniforme] = useState('');
  const [talle, setTalle] = useState('');
  const [color, setColor] = useState('');
  const [stock, setStock] = useState('');
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    obtenerDatos();
  }, []);

  async function obtenerDatos() {
    setCargando(true);
    const { data: cats } = await supabase.from('categorias').select('*').order('id');
    if (cats) {
      setCategorias(cats);
      if (cats.length > 0 && !categoriaId) setCategoriaId(cats[0].id);
    }

    const { data, error } = await supabase
      .from('productos')
      .select(`
        *,
        categorias (nombre, es_institucional),
        variantes (id, talle, color, stock)
      `)
      .eq('activo', true)
      .order('id', { ascending: false });

    if (error) {
      console.error('Error cargando catálogo:', error);
    } else {
      setProductos(data);
    }
    setCargando(false);
  }

  async function cambiarStock(varianteId, stockActual, cambio) {
    console.log('Clic detectado:', { varianteId, stockActual, cambio });
    const nuevoStock = stockActual + cambio;
    if (nuevoStock < 0) return;

    const { error } = await supabase
      .from('variantes')
      .update({ stock: nuevoStock })
      .eq('id', varianteId);

    if (error) {
      alert('Error al actualizar stock: ' + error.message);
      return;
    }

    // Actualizar la pantalla al instante sin recargar todo
    setProductos((prev) =>
      prev.map((prod) => ({
        ...prod,
        variantes: prod.variantes.map((v) =>
          v.id === varianteId ? { ...v, stock: nuevoStock } : v
        ),
      }))
    );
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setGuardando(true);

    const { data: nuevoProducto, error: errorProd } = await supabase
      .from('productos')
      .insert([
        {
          categoria_id: Number(categoriaId),
          nombre,
          precio: Number(precio),
          tipo_uniforme: tipoUniforme || null,
          activo: true,
        },
      ])
      .select()
      .single();

    if (errorProd) {
      alert('Error al guardar producto: ' + errorProd.message);
      setGuardando(false);
      return;
    }

    if (talle || color || stock) {
      const { error: errorVar } = await supabase.from('variantes').insert([
        {
          producto_id: nuevoProducto.id,
          talle: talle || 'Único',
          color: color || 'Sin especificar',
          stock: Number(stock) || 0,
        },
      ]);

      if (errorVar) {
        alert('Producto creado, pero falló el stock: ' + errorVar.message);
      }
    }

    setNombre('');
    setPrecio('');
    setTipoUniforme('');
    setTalle('');
    setColor('');
    setStock('');
    setMostrarForm(false);
    setGuardando(false);
    obtenerDatos();
  }

  const productosFiltrados = productos.filter((prod) => {
    if (filtro === 'spb') return prod.categorias?.es_institucional === true;
    if (filtro === 'casual') return prod.categorias?.es_institucional === false;
    return true;
  });

  if (cargando) return <p style={{ padding: '20px', fontFamily: 'sans-serif' }}>Cargando inventario...</p>;

  return (
    <div style={{ padding: '20px', fontFamily: 'sans-serif', maxWidth: '1200px', margin: '0 auto', textAlign: 'left' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
        <h1 style={{ margin: 0 }}>Catálogo del Local</h1>
        <button
          onClick={() => setMostrarForm(!mostrarForm)}
          style={{
            backgroundColor: mostrarForm ? '#666' : '#1a56db',
            color: 'white',
            border: 'none',
            padding: '10px 16px',
            borderRadius: '6px',
            cursor: 'pointer',
            fontWeight: 'bold',
          }}
        >
          {mostrarForm ? 'Cerrar Formulario' : '+ Agregar Producto'}
        </button>
      </div>

      {mostrarForm && (
        <form
          onSubmit={handleSubmit}
          style={{
            marginTop: '20px',
            marginBottom: '25px',
            padding: '20px',
            border: '1px solid #ccc',
            borderRadius: '8px',
            backgroundColor: '#f9f9f9',
            color: '#222',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '15px',
          }}
        >
          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold' }}>Nombre de la prenda *</label>
            <input
              type="text"
              required
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Ej: Pantalón Ripstop SPB"
              style={{ width: '100%', padding: '8px', boxSizing: 'border-box' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold' }}>Categoría *</label>
            <select
              value={categoriaId}
              onChange={(e) => setCategoriaId(e.target.value)}
              style={{ width: '100%', padding: '8px', boxSizing: 'border-box' }}
            >
              {categorias.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.nombre} {cat.es_institucional ? '(SPB)' : ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold' }}>Precio ($) *</label>
            <input
              type="number"
              required
              min="0"
              value={precio}
              onChange={(e) => setPrecio(e.target.value)}
              placeholder="Ej: 45000"
              style={{ width: '100%', padding: '8px', boxSizing: 'border-box' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold' }}>Tipo de uniforme (opcional)</label>
            <input
              type="text"
              value={tipoUniforme}
              onChange={(e) => setTipoUniforme(e.target.value)}
              placeholder="Ej: Diario, Fajina, Gala"
              style={{ width: '100%', padding: '8px', boxSizing: 'border-box' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold' }}>Talle inicial</label>
            <input
              type="text"
              value={talle}
              onChange={(e) => setTalle(e.target.value)}
              placeholder="Ej: M, L, 42"
              style={{ width: '100%', padding: '8px', boxSizing: 'border-box' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold' }}>Color</label>
            <input
              type="text"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              placeholder="Ej: Verde Oliva, Negro"
              style={{ width: '100%', padding: '8px', boxSizing: 'border-box' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold' }}>Stock (unidades)</label>
            <input
              type="number"
              min="0"
              value={stock}
              onChange={(e) => setStock(e.target.value)}
              placeholder="Ej: 10"
              style={{ width: '100%', padding: '8px', boxSizing: 'border-box' }}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'end' }}>
            <button
              type="submit"
              disabled={guardando}
              style={{
                width: '100%',
                padding: '9px',
                backgroundColor: '#2d4a22',
                color: 'white',
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer',
                fontWeight: 'bold',
              }}
            >
              {guardando ? 'Guardando...' : 'Guardar en Catálogo'}
            </button>
          </div>
        </form>
      )}

      <div style={{ margin: '20px 0', display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
        <button onClick={() => setFiltro('todos')}>Todos</button>
        <button onClick={() => setFiltro('casual')}>Indumentaria General</button>
        <button
          onClick={() => setFiltro('spb')}
          style={{
            backgroundColor: '#2d4a22',
            color: 'white',
            fontWeight: 'bold',
            border: 'none',
            padding: '6px 12px',
            cursor: 'pointer',
            borderRadius: '4px',
          }}
        >
          Sección Exclusiva SPB
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '20px' }}>
        {productosFiltrados.map((prod) => (
          <div
            key={prod.id}
            style={{
              border: prod.categorias?.es_institucional ? '2px solid #2d4a22' : '1px solid #ddd',
              borderRadius: '8px',
              padding: '15px',
            }}
          >
            {prod.categorias?.es_institucional && (
              <span style={{ fontSize: '12px', background: '#2d4a22', color: '#fff', padding: '2px 6px', borderRadius: '4px' }}>
                Reglamentario SPB
              </span>
            )}

            <h3 style={{ marginBottom: '4px' }}>{prod.nombre}</h3>
            <p style={{ color: '#666', fontSize: '14px', marginTop: 0 }}>{prod.categorias?.nombre}</p>
            <p style={{ fontWeight: 'bold', fontSize: '18px' }}>${prod.precio}</p>

            {prod.tipo_uniforme && (
              <p style={{ fontSize: '13px' }}>
                <strong>Uso:</strong> {prod.tipo_uniforme}
              </p>
            )}

            <div style={{ marginTop: '10px' }}>
              <strong>Disponibilidad:</strong>
              <ul style={{ listStyle: 'none', paddingLeft: 0, fontSize: '13px', marginTop: '8px' }}>
                {prod.variantes?.map((v) => (
                  <li
                    key={v.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: '6px',
                      padding: '4px 0',
                      borderBottom: '1px solid #eee',
                    }}
                  >
                    <span>
                      Talle {v.talle} ({v.color})
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <button
                        onClick={() => cambiarStock(v.id, v.stock, -1)}
                        disabled={v.stock === 0}
                        style={{
                          width: '24px',
                          height: '24px',
                          cursor: v.stock === 0 ? 'not-allowed' : 'pointer',
                          borderRadius: '4px',
                          border: '1px solid #ccc',
                        }}
                      >
                        -
                      </button>
                      <strong style={{ minWidth: '38px', textAlign: 'center' }}>{v.stock} un.</strong>
                      <button
                        onClick={() => cambiarStock(v.id, v.stock, 1)}
                        style={{
                          width: '24px',
                          height: '24px',
                          cursor: 'pointer',
                          borderRadius: '4px',
                          border: '1px solid #ccc',
                        }}
                      >
                        +
                      </button>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
