const { randomUUID } = require('crypto');

const TIMEOUT_MS = 15000;

function createError(status, message) {
    const error = new Error(message);
    error.status = status;
    return error;
}

// POST con JSON y control de errores hacia otro servicio
async function postJson(url, body) {
    let response;

    try {
        response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
            signal: AbortSignal.timeout(TIMEOUT_MS)
        });
    } catch (error) {
        if (error.name === 'TimeoutError' || error.name === 'AbortError') {
            throw createError(504, `Timeout llamando a ${url}`);
        }
        throw createError(502, `No se pudo conectar con ${url}`);
    }

    if (!response.ok) {
        throw createError(502, `${url} respondió con estado ${response.status}`);
    }

    return response.json();
}

async function execute() {

    // 1. Adquirir una muestra nueva
    const sample = await postJson(process.env.ACQUISITION_URL, {});

    // 2. Pedir la predicción con las features de esa muestra
    const prediction = await postJson(process.env.PREDICTION_URL, {
        features: sample.features,
        meta: {
            dataId: sample.dataId,
            source: 'orchestrator',
            correlationId: randomUUID()
        }
    });

    // 3. Respuesta compacta para el frontend
    return {
        dataId: sample.dataId,
        predictionId: prediction.predictionId,
        prediction: prediction.prediction,
        timestamp: new Date().toISOString()
    };
}

module.exports = { execute };