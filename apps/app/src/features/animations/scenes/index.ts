import type { Scene } from '../engine';
import acuerdoFamiliarDePantallas from './acuerdo-familiar-de-pantallas';
import arrulloParaDormir from './arrullo-para-dormir';
import avioncitoEnCasa from './avioncito-en-casa';
import avioncitosDePapel from './avioncitos-de-papel';
import bibliotecaDelBarrio from './biblioteca-del-barrio';
import busquedaDelTesoroEnLaPlaza from './busqueda-del-tesoro-en-la-plaza';
import cajaDeCalma from './caja-de-calma';
import caminataOBiciConCharla from './caminata-o-bici-con-charla';
import caminoDeAlmohadones from './camino-de-almohadones';
import canastaDeTesoros from './canasta-de-tesoros';
import cancionesConGestos from './canciones-con-gestos';
import celularACargarFueraDelCuarto from './celular-a-cargar-fuera-del-cuarto';
import cenaACargoDelAdolescente from './cena-a-cargo-del-adolescente';
import circuitoEnElLiving from './circuito-en-el-living';
import cocinaSinFuego from './cocina-sin-fuego';
import contarLoCotidiano from './contar-lo-cotidiano';
import cucuTrasLaManta from './cucu-tras-la-manta';
import dadoYTurnos from './dado-y-turnos';
import desafioDeEquilibrio from './desafio-de-equilibrio';
import dibujoACiegas from './dibujo-a-ciegas';
import disfracesConLoQueHay from './disfraces-con-lo-que-hay';
import entrenamientoEnCasa from './entrenamiento-en-casa';
import estacionDePiso from './estacion-de-piso';
import finalConAviso from './final-con-aviso';
import flotaOSeHunde from './flota-o-se-hunde';
import fuerteConSabanas from './fuerte-con-sabanas';
import huertaEnMacetas from './huerta-en-macetas';
import inventarUnJuegoDeMesa from './inventar-un-juego-de-mesa';
import juegosDePatioDeSiempre from './juegos-de-patio-de-siempre';
import leerConPreguntas from './leer-con-preguntas';
import mapaDelBarrio from './mapa-del-barrio';
import mesaSinPantallas from './mesa-sin-pantallas';
import musicaYMovimiento from './musica-y-movimiento';
import naipesYMemotest from './naipes-y-memotest';
import panzaAlPisoConEspejo from './panza-al-piso-con-espejo';
import preguntasDeLaSemana from './preguntas-de-la-semana';
import respirarSoplandoVelitas from './respirar-soplando-velitas';
import rutinaParaDormir from './rutina-para-dormir';
import semaforoDeLaCalma from './semaforo-de-la-calma';
import teatroDeSombras from './teatro-de-sombras';
import torreDeVasos from './torre-de-vasos';
import videoFamiliar from './video-familiar';

/** Escena de cada actividad, por su slug (las actividades nuevas usan la genérica de su categoría). */
export const SCENES: Record<string, Scene> = {
  'acuerdo-familiar-de-pantallas': acuerdoFamiliarDePantallas,
  'arrullo-para-dormir': arrulloParaDormir,
  'avioncito-en-casa': avioncitoEnCasa,
  'avioncitos-de-papel': avioncitosDePapel,
  'biblioteca-del-barrio': bibliotecaDelBarrio,
  'busqueda-del-tesoro-en-la-plaza': busquedaDelTesoroEnLaPlaza,
  'caja-de-calma': cajaDeCalma,
  'caminata-o-bici-con-charla': caminataOBiciConCharla,
  'camino-de-almohadones': caminoDeAlmohadones,
  'canasta-de-tesoros': canastaDeTesoros,
  'canciones-con-gestos': cancionesConGestos,
  'celular-a-cargar-fuera-del-cuarto': celularACargarFueraDelCuarto,
  'cena-a-cargo-del-adolescente': cenaACargoDelAdolescente,
  'circuito-en-el-living': circuitoEnElLiving,
  'cocina-sin-fuego': cocinaSinFuego,
  'contar-lo-cotidiano': contarLoCotidiano,
  'cucu-tras-la-manta': cucuTrasLaManta,
  'dado-y-turnos': dadoYTurnos,
  'desafio-de-equilibrio': desafioDeEquilibrio,
  'dibujo-a-ciegas': dibujoACiegas,
  'disfraces-con-lo-que-hay': disfracesConLoQueHay,
  'entrenamiento-en-casa': entrenamientoEnCasa,
  'estacion-de-piso': estacionDePiso,
  'final-con-aviso': finalConAviso,
  'flota-o-se-hunde': flotaOSeHunde,
  'fuerte-con-sabanas': fuerteConSabanas,
  'huerta-en-macetas': huertaEnMacetas,
  'inventar-un-juego-de-mesa': inventarUnJuegoDeMesa,
  'juegos-de-patio-de-siempre': juegosDePatioDeSiempre,
  'leer-con-preguntas': leerConPreguntas,
  'mapa-del-barrio': mapaDelBarrio,
  'mesa-sin-pantallas': mesaSinPantallas,
  'musica-y-movimiento': musicaYMovimiento,
  'naipes-y-memotest': naipesYMemotest,
  'panza-al-piso-con-espejo': panzaAlPisoConEspejo,
  'preguntas-de-la-semana': preguntasDeLaSemana,
  'respirar-soplando-velitas': respirarSoplandoVelitas,
  'rutina-para-dormir': rutinaParaDormir,
  'semaforo-de-la-calma': semaforoDeLaCalma,
  'teatro-de-sombras': teatroDeSombras,
  'torre-de-vasos': torreDeVasos,
  'video-familiar': videoFamiliar,
};
