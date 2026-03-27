import React, { useEffect, useMemo, useRef, useState } from 'react';
import { appConfig, getFacialDb } from './config';

const genderLabels = {
  female: 'mujer',
  man: 'hombre',
  male: 'hombre',
  woman: 'mujer',
};

const emotionLabels = {
  angry: 'enojo',
  disgust: 'desagrado',
  fear: 'miedo',
  happy: 'alegría',
  neutral: 'neutral',
  sad: 'tristeza',
  surprise: 'sorpresa',
};

const raceLabels = {
  asian: 'asiático',
  black: 'afrodescendiente',
  indian: 'india descendiente',
  'latino hispanic': 'latino',
  'middle eastern': 'medioriental',
  white: 'tez clara',
};

function translateLabel(labels, value) {
  if (!value) {
    return null;
  }

  const normalizedValue = String(value).trim().toLowerCase();
  return labels[normalizedValue] || value;
}

function App() {
  const facialRecognitionModel = appConfig.REACT_APP_FACE_RECOGNITION_MODEL || 'Facenet';
  const faceDetector = appConfig.REACT_APP_DETECTOR_BACKEND || 'opencv';
  const distanceMetric = appConfig.REACT_APP_DISTANCE_METRIC || 'cosine';
  const serviceEndpoint = (appConfig.REACT_APP_SERVICE_ENDPOINT || '').replace(/\/$/, '');
  const antiSpoofing = appConfig.REACT_APP_ANTI_SPOOFING === '1';

  const videoRef = useRef(null);
  const canvasRef = useRef(null);

  const [isVerified, setIsVerified] = useState(null);
  const [identity, setIdentity] = useState(null);
  const [isAnalyzed, setIsAnalyzed] = useState(null);
  const [analysis, setAnalysis] = useState([]);
  const [cameraError, setCameraError] = useState(null);
  const [pendingAction, setPendingAction] = useState(null);

  const facialDb = useMemo(() => getFacialDb(), []);
  const hasReferenceFaces = Object.keys(facialDb).length > 0;
  const logoSrc = `${process.env.PUBLIC_URL || ''}/logo-dimacofi.png`;
  const isProcessing = pendingAction !== null;
  const pendingStatusLabel =
    pendingAction === 'verify'
      ? 'Verificando identidad'
      : pendingAction === 'analyze'
        ? 'Analizando rostro'
        : null;

  const systemNotices = useMemo(() => {
    const nextNotices = [];

    if (!serviceEndpoint) {
      nextNotices.push('Falta configurar el endpoint del backend.');
    }

    if (cameraError) {
      nextNotices.push(cameraError);
    }

    if (!hasReferenceFaces) {
      nextNotices.push('No hay rostros de referencia configurados.');
    }

    return nextNotices;
  }, [cameraError, hasReferenceFaces, serviceEndpoint]);

  const resultCard = useMemo(() => {
    if (pendingAction === 'verify') {
      return {
        badge: 'Verificando...',
        description: 'Estamos comparando el rostro con los registros disponibles.',
        headline: 'Verificación en curso',
        tone: 'loading',
      };
    }

    if (pendingAction === 'analyze') {
      return {
        badge: 'Analizando...',
        description: 'Estamos estimando los atributos del rostro capturado.',
        headline: 'Análisis en curso',
        tone: 'loading',
      };
    }

    if (isVerified === true) {
      return {
        badge: 'Verificación exitosa',
        description: 'El rostro coincide con uno de los registros disponibles.',
        headline: identity ? `Bienvenido, ${identity}` : 'Identidad verificada',
        tone: 'success',
      };
    }

    if (isVerified === false) {
      return {
        badge: 'Verificación fallida',
        description: 'No se encontró coincidencia con los registros configurados.',
        headline: 'Rostro no verificado',
        tone: 'danger',
      };
    }

    if (isAnalyzed === true && analysis.length > 0) {
      return {
        badge: 'Análisis completado',
        description: 'Se muestran los atributos estimados detectados en la captura.',
        headline: 'Análisis facial generado',
        tone: 'info',
      };
    }

    return {
      badge: 'Listo para capturar',
      description: 'Centra el rostro en cámara y usa una de las acciones disponibles.',
      headline: 'Kiosco preparado',
      tone: 'neutral',
    };
  }, [analysis, identity, isAnalyzed, isVerified, pendingAction]);

  useEffect(() => {
    const video = videoRef.current;
    let stream;

    if (!video) {
      return undefined;
    }

    const getVideo = async () => {
      try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          setCameraError('La cámara web no está disponible en este navegador.');
          return;
        }

        stream = await navigator.mediaDevices.getUserMedia({ video: true });
        video.srcObject = stream;
        await video.play();
        setCameraError(null);
      } catch (err) {
        setCameraError('Error al acceder a la cámara. Revisa los permisos del navegador.');
        console.error('Error al acceder a la cámara:', err);
      }
    };

    getVideo();

    return () => {
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  const captureImage = (task) => {
    setPendingAction(task);
    setIsVerified(null);
    setIdentity(null);

    if (!serviceEndpoint) {
      console.error('Falta REACT_APP_SERVICE_ENDPOINT.');
      setPendingAction(null);
      return;
    }

    const video = videoRef.current;
    const canvas = canvasRef.current;

    if (!video || !canvas || !video.videoWidth || !video.videoHeight) {
      setPendingAction(null);
      return;
    }

    const context = canvas.getContext('2d');

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    context.drawImage(video, 0, 0, canvas.width, canvas.height);

    const nextBase64Image = canvas.toDataURL('image/png');

    if (!nextBase64Image) {
      setPendingAction(null);
      return;
    }

    if (task === 'verify') {
      verify(nextBase64Image);
      return;
    }

    if (task === 'analyze') {
      analyze(nextBase64Image);
      return;
    }

    setPendingAction(null);
  };

  const verify = async (capturedImage) => {
    try {
      if (!hasReferenceFaces) {
        setIsVerified(false);
        return;
      }

      let matchFound = false;

      for (const key in facialDb) {
        const targetEmbedding = facialDb[key];

        const requestBody = JSON.stringify({
          model_name: facialRecognitionModel,
          detector_backend: faceDetector,
          distance_metric: distanceMetric,
          align: true,
          img1: capturedImage,
          img2: targetEmbedding,
          enforce_detection: false,
          anti_spoofing: antiSpoofing,
        });

        const response = await fetch(`${serviceEndpoint}/verify`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: requestBody,
        });

        const data = await response.json();

        if (response.status !== 200) {
          console.log(data.error);
          setIsVerified(false);
          return;
        }

        if (data.verified === true) {
          matchFound = true;
          setIsVerified(true);
          setIsAnalyzed(false);
          setIdentity(key);
          break;
        }
      }

      if (!matchFound) {
        setIsVerified(false);
      }
    } catch (error) {
      console.error('Excepción al verificar la imagen:', error);
    } finally {
      setPendingAction(null);
    }
  };

  const analyze = async (capturedImage) => {
    const result = [];
    setIsAnalyzed(false);

    try {
      const requestBody = JSON.stringify({
        detector_backend: faceDetector,
        align: true,
        img: capturedImage,
        enforce_detection: false,
        anti_spoofing: antiSpoofing,
      });

      const response = await fetch(`${serviceEndpoint}/analyze`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: requestBody,
      });

      const data = await response.json();

      if (response.status !== 200) {
        console.log(data.error);
        return result;
      }

      for (const instance of data.results) {
        const summaryParts = [
          instance.age !== undefined ? `${Math.round(instance.age)} años aprox.` : null,
          instance.dominant_race ? `perfil ${translateLabel(raceLabels, instance.dominant_race)}` : null,
          instance.dominant_gender ? `género ${translateLabel(genderLabels, instance.dominant_gender)}` : null,
          instance.dominant_emotion ? `emoción ${translateLabel(emotionLabels, instance.dominant_emotion)}` : null,
        ].filter(Boolean);
        const summary = summaryParts.join(' | ');

        console.log(summary);
        result.push(summary);
      }

      if (result.length > 0) {
        setIsAnalyzed(true);
        setIsVerified(null);
        setAnalysis(result);
      }
    } catch (error) {
      console.error('Excepción al analizar la imagen:', error);
    } finally {
      setPendingAction(null);
    }

    return result;
  };

  return (
    <div className="app-shell">
      <div className="app-frame">
        <header className="hero-banner">
          <div className="brand-block">
            <img alt="Dimacofi" className="brand-mark" src={logoSrc} />

            <div>
              <p className="eyebrow">Dimacofi</p>
              <h1>Kiosko de reconocimiento facial</h1>
              <p className="hero-copy">Interfaz para verificación y análisis facial.</p>
            </div>
          </div>
        </header>

        <main className="kiosk-board">
          <section aria-live="polite" className={`result-card result-card--${resultCard.tone}`}>
            <div className="result-card__header">
              <div>
                <p className="section-label">Resultado actual</p>
                <h2>{resultCard.headline}</h2>
              </div>

              <span className={`status-chip status-chip--${resultCard.tone}`}>{resultCard.badge}</span>
            </div>

            <p className="result-description">{resultCard.description}</p>

            {pendingAction === null && isAnalyzed === true && analysis.length > 0 ? (
              <ul className="analysis-list">
                {analysis.map((item, index) => (
                  <li className="analysis-item" key={`${item}-${index}`}>
                    {item}
                  </li>
                ))}
              </ul>
            ) : null}

            {systemNotices.length > 0 ? (
              <div className="notice-list">
                {systemNotices.map((notice, index) => (
                  <div className="notice-pill" key={`${notice}-${index}`}>
                    {notice}
                  </div>
                ))}
              </div>
            ) : null}
          </section>

          <section className="camera-card">
            <div className="camera-card__header">
              <div>
                <p className="section-label">Cámara en vivo</p>
                <h2>Centra el rostro dentro del encuadre</h2>
              </div>

              <div className="camera-meta">
                <span>{facialRecognitionModel}</span>
                <span>{faceDetector}</span>
                <span>{distanceMetric}</span>
              </div>
            </div>

            <div className="camera-stage">
              <video className="camera-video" ref={videoRef} muted playsInline />

              {isProcessing ? (
                <div className="camera-overlay camera-overlay--loading">
                  <div aria-hidden="true" className="loading-indicator" />
                  <strong>{pendingStatusLabel}</strong>
                  <span>Espera un momento mientras procesamos la captura.</span>
                </div>
              ) : cameraError ? (
                <div className="camera-overlay">
                  <strong>Cámara no disponible</strong>
                  <span>{cameraError}</span>
                </div>
              ) : null}
            </div>

            <div className="button-row">
              <button className="primary-button" disabled={isProcessing} onClick={() => captureImage('verify')} type="button">
                {pendingAction === 'verify' ? 'Verificando...' : 'Verificar'}
              </button>
              <button className="secondary-button" disabled={isProcessing} onClick={() => captureImage('analyze')} type="button">
                {pendingAction === 'analyze' ? 'Analizando...' : 'Analizar'}
              </button>
            </div>

            <p className="capture-hint">Si el navegador solicita acceso, autoriza la cámara para continuar.</p>

            <canvas className="hidden-canvas" ref={canvasRef} />
          </section>
        </main>
      </div>
    </div>
  );
}

export default App;
