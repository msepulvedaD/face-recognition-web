import React, { useEffect, useMemo, useRef, useState } from 'react';
import { appConfig, getFacialDb } from './config';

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

  const facialDb = useMemo(() => getFacialDb(), []);

  useEffect(() => {
    const video = videoRef.current;
    let stream;

    if (!video) {
      return undefined;
    }

    const getVideo = async () => {
      try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          setCameraError('Webcam is not available in this browser.');
          return;
        }

        stream = await navigator.mediaDevices.getUserMedia({ video: true });
        video.srcObject = stream;
        await video.play();
        setCameraError(null);
      } catch (err) {
        setCameraError('Error accessing webcam. Check browser permissions.');
        console.error('Error accessing webcam: ', err);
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
    setIsVerified(null);
    setIdentity(null);

    if (!serviceEndpoint) {
      console.error('REACT_APP_SERVICE_ENDPOINT is missing.');
      return;
    }

    const video = videoRef.current;
    const canvas = canvasRef.current;

    if (!video || !canvas || !video.videoWidth || !video.videoHeight) {
      return;
    }

    const context = canvas.getContext('2d');

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    context.drawImage(video, 0, 0, canvas.width, canvas.height);

    const nextBase64Image = canvas.toDataURL('image/png');

    if (!nextBase64Image) {
      return;
    }

    if (task === 'verify') {
      verify(nextBase64Image);
      return;
    }

    if (task === 'analyze') {
      analyze(nextBase64Image);
    }
  };

  const verify = async (capturedImage) => {
    try {
      if (Object.keys(facialDb).length === 0) {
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
      console.error('Exception while verifying image:', error);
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
        const summary = `${instance.age} years old ${instance.dominant_race} ${instance.dominant_gender} with ${instance.dominant_emotion} mood.`;
        console.log(summary);
        result.push(summary);
      }

      if (result.length > 0) {
        setIsAnalyzed(true);
        setIsVerified(null);
        setAnalysis(result);
      }
    } catch (error) {
      console.error('Exception while analyzing image:', error);
    }

    return result;
  };

  return (
    <div
      className="App"
      style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        minHeight: '100vh',
        textAlign: 'center',
        backgroundColor: '#282c34',
        color: 'white',
      }}
    >
      <header className="App-header">
        <h1>DeepFace React App</h1>
        {!serviceEndpoint && <p style={{ color: 'orange' }}>Missing backend endpoint configuration.</p>}
        {cameraError && <p style={{ color: 'orange' }}>{cameraError}</p>}
        {Object.keys(facialDb).length === 0 && <p style={{ color: 'orange' }}>No reference faces configured.</p>}
        {isVerified === true && <p style={{ color: 'green' }}>Verified. Welcome {identity}</p>}
        {isVerified === false && <p style={{ color: 'red' }}>Not Verified</p>}
        {isAnalyzed === true && <p style={{ color: 'green' }}>{analysis.join()}</p>}
        <video ref={videoRef} style={{ width: '100%', maxWidth: '500px' }} />
        <br></br><br></br>
        <button onClick={() => captureImage('verify')}>Verify</button>
        <button onClick={() => captureImage('analyze')}>Analyze</button>
        <br></br><br></br>
        <canvas ref={canvasRef} style={{ display: 'none' }} />
      </header>
    </div>
  );
}

export default App;
