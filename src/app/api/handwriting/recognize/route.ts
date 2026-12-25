import { NextRequest, NextResponse } from "next/server";

// Cấu trúc một nét vẽ gồm mảng tọa độ X, mảng tọa độ Y, và mảng thời gian
export type InkStroke = [number[], number[], number[]];

// Cấu trúc dữ liệu gửi từ client đến server
interface HandwritingRequestBody {
  strokes: InkStroke[];
  width?: number;
  height?: number;
}

export async function POST(request: NextRequest) {  //Xử lý POST request từ client 
  try {
    // Lấy dữ liệu từ body của request
    const body: HandwritingRequestBody = await request.json();
    const { strokes, width = 300, height = 300 } = body;

    // Nếu chưa vẽ nét nào thì trả về mảng rỗng
    if (!strokes || !Array.isArray(strokes) || strokes.length === 0) {
      return NextResponse.json({ candidates: [] });
    }

    // Đóng gói payload chuẩn theo định dạng Google Input Tools IME
    const payload = {
      app_version: 0.4,     // Phiên bản ứng dụng
      api_level: "533.0.0",  // Mức API của Google Input Tools
      device: "5",  // Mã thiết bị (có thể là bất kỳ giá trị nào)
      input_type: "0",  // Loại đầu vào (0 = chữ viết tay)
      options: "enable_pre_space",  // Tùy chọn để cho phép khoảng trắng trước khi nhận dạng
      requests: [
        {
          writing_guide: {
            writing_area_width: width,
            writing_area_height: height,
          },
          ink: strokes,
          language: "zh_sim_tw",
        },
      ],
    };

    // Gọi API nhận dạng chữ viết tay tiếng Trung
    const response = await fetch(
      "https://inputtools.google.com/request?itc=zh-t-i0-handwrit&app=translate",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      }
    );

    if (!response.ok) {
      throw new Error(`Google API responded with status ${response.status}`);
    }

    const data = await response.json();

    // Dữ liệu trả về có cấu trúc: ["SUCCESS", [[..., ["人", "入", "人人", ...]]]]
    if (
      Array.isArray(data) &&
      data[0] === "SUCCESS" &&
      data[1]?.[0]?.[1] &&
      Array.isArray(data[1][0][1])
    ) {
      const candidates: string[] = data[1][0][1];
      // Lấy tối đa 10 ứng viên đầu tiên
      return NextResponse.json({ candidates: candidates.slice(0, 10) });
    }

    return NextResponse.json({ candidates: [] });
  } catch (error) {
    console.error("Lỗi khi nhận diện chữ Hán viết tay:", error);
    return NextResponse.json(
      { error: "Không thể nhận diện nét chữ", candidates: [] },
      { status: 500 }
    );
  }
}