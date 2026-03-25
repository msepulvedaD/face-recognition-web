import os

from deepface import DeepFace


def parse_models(env_name):
    value = os.getenv(env_name, "")
    return [item.strip() for item in value.split(",") if item.strip()]


for model_name in parse_models("PRELOAD_FACE_RECOGNITION_MODELS"):
    DeepFace.build_model(task="facial_recognition", model_name=model_name)

for model_name in parse_models("PRELOAD_FACIAL_ATTRIBUTE_MODELS"):
    DeepFace.build_model(task="facial_attribute", model_name=model_name)

for model_name in parse_models("PRELOAD_FACE_DETECTOR_MODELS"):
    DeepFace.build_model(task="face_detector", model_name=model_name)
