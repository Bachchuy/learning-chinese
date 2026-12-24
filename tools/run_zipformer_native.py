"""Run native benchmark in a dedicated process with explicit ONNX Runtime DLL.
Windows system ONNX Runtime may be older; never modify System32 or global PATH.
"""
import ctypes
import importlib.util
import os
from pathlib import Path
import sys
if os.name=="nt":
    spec=importlib.util.find_spec("onnxruntime")
    if not spec or not spec.origin:raise RuntimeError("Install a compatible onnxruntime in the selected Python environment")
    capi=Path(spec.origin).parent/"capi"
    dll=capi/"onnxruntime.dll"
    if not dll.is_file():raise RuntimeError("Explicit ONNX Runtime DLL missing")
    dll_dir=os.add_dll_directory(str(capi))
    runtime=ctypes.WinDLL(str(dll))
from benchmark_offline_asr import main
if __name__=="__main__":main()
