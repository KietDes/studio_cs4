/**
 * NỘI DUNG BAN ĐẦU: quy trình, quy định, nội quy, hỏi đáp của cả phim trường và thiết bị.
 * Đây là bản gốc để nạp vào trang tính "Nội dung" và "Hỏi đáp" lần đầu. Sau đó sửa trong trang admin, mục Nội dung.
 * Cụm trong { } tự thay bằng số trong Cấu hình, nên đổi quy định ở một chỗ là mọi nơi đổi theo.
 * Đổi file này thì chạy: python build_webapp.py --noi-dung  (tạo lại he-thong/noi-dung-goc.js cho lúc chưa tải được dữ liệu mới)
 */
var ND_PHAN = ['Mượn Studio', 'Mượn thiết bị', 'Nội quy Studio', 'Giảng viên phụ trách'];
var ND_SO_GOC = { toiDaMon: '2', toiDaNgay: '3', gioMo: '8h00', gioDong: '17h00', ngayMo: 'thứ 2 đến thứ 7', soNhacKhoa: '2', noiNhanTra: 'Phòng F401, Cơ sở 4', lienHe: 'Nguyễn Tuấn Kiệt – 0971 367 503', phienBan: '1.1', ngayBanHanh: '28/12/2026' };

// [phần, tiêu đề, [các ý], nhãn nhấn mạnh]. Mỗi ý viết: câu ngắn hiện trên trang || nguyên văn (email, bản in, trợ lý dùng nguyên văn)
var NOI_DUNG_DAU = [
  ['Mượn Studio', 'Các bước', [
    'Chọn giờ trống || Vào mục Phim trường, bấm vào giờ trống trên lịch.',
    'Ghi nội dung || Ghi nội dung sử dụng, xác nhận đã đọc nội quy rồi gửi.',
    'Nhận email || Nhận email xác nhận sau 10 đến 30 phút.',
    'Nhận phòng, chụp hình || Đến nhận phòng đúng giờ, chụp hình phòng khi nhận và khi trả.']],
  ['Mượn Studio', 'Chụp hình khi nhận và trả', [
    'Nhận phòng: chụp toàn cảnh || Khi nhận phòng: chụp toàn cảnh, phông vô cực (cả phần cong), phông nền treo, tủ đồ, bàn ghế, thiết bị.',
    'Thấy hỏng: báo ngay || Hư hỏng có sẵn: báo ngay cho người phụ trách trước khi sử dụng.',
    'Trả phòng: chụp lại các góc đó || Khi trả phòng: chụp lại đúng các góc đó sau khi đã dọn dẹp, xếp ghế, cuộn phông, tắt điện.',
    'Hỏng không báo: tính cho bạn || Hư hỏng không báo khi nhận phòng sẽ tính cho lượt mượn của bạn.'], 'Bắt buộc'],
  ['Mượn Studio', 'Giữ chỗ và hủy', [
    'Ai đặt trước giữ chỗ trước || Giờ còn trống được giữ ngay cho người đăng ký trước. Giờ đã có người mượn thì chọn giờ khác.',
    'Không dùng thì hủy sớm || Không dùng nữa thì hủy trong mục Lượt của tôi trước giờ nhận phòng, để người khác mượn được.']],
  ['Mượn thiết bị', 'Các bước', [
    'Chọn ngày giờ || Vào mục Mượn thiết bị, chọn giờ nhận và hạn trả.',
    'Chọn máy || Chọn thiết bị còn trống, ghi mục đích: môn học, sự kiện, đơn vị.',
    'Gửi phiếu, chờ kết quả || Phiếu trong mức quy định được duyệt ngay. Phiếu vượt mức chờ quản lý duyệt.',
    'Mang thẻ đến nhận tại {noiNhanTra} || Đến {noiNhanTra} nhận thiết bị, mang thẻ sinh viên hoặc thẻ cán bộ để đối chiếu.']],
  ['Mượn thiết bị', 'Thời gian và số lượng', [
    '{gioMo} – {gioDong} | {ngayMo} || Giờ nhận, trả: {gioMo} đến {gioDong}, {ngayMo}.',
    '{toiDaMon} thiết bị, {toiDaNgay} ngày | tối đa mỗi lần || Mỗi lần tối đa {toiDaMon} thiết bị, tối đa {toiDaNgay} ngày.',
    'Báo trước 1 ngày | nếu mượn qua đêm || Mượn qua đêm: đăng ký trước 1 ngày và chờ quản lý duyệt.',
    'Xin gia hạn | trước hạn trả || Cần thêm ngày: bấm Xin gia hạn trước hạn trả.'], 'Cần nhớ'],
  ['Mượn thiết bị', 'Khi nhận và sử dụng', [
    'Chụp tình trạng máy trước khi rời đi || Kiểm tra máy, chụp ảnh hoặc quay video tình trạng trước khi rời nơi nhận.',
    'Hỏng, mất: báo ngay, không tự sửa || Thiết bị lỗi, hỏng, mất: báo ngay, không tự sửa.',
    'Làm hỏng, làm mất: bồi thường 100% || Người mượn chịu trách nhiệm trong suốt thời gian mượn. Hỏng do dùng sai hoặc làm mất thì bồi thường 100% giá trị thiết bị.']],
  ['Mượn thiết bị', 'Khi trả', [
    'Trả đúng hạn tại {noiNhanTra} || Trả đúng hạn tại {noiNhanTra}.',
    'Có email xác nhận đã trả || Quản lý kiểm tra và chụp ảnh tình trạng, sau đó bạn nhận email xác nhận đã trả.',
    'Trễ {soNhacKhoa} lần nhắc: khóa mượn || Trễ hạn {soNhacKhoa} lần nhắc thì bị khóa quyền mượn. Muốn mở lại, trả thiết bị rồi liên hệ quản lý.']],
  ['Nội quy Studio', 'Phông vô cực (nền trắng)', [
    'Cởi giày, dép || Cởi giày, dép trước khi bước vào phông.',
    'Không tự đưa vật nặng vào || Không kéo, mang vật nặng (bàn, ghế, chân máy, đèn…) vào phông khi chưa có giảng viên/người phụ trách giám sát, dễ trầy xước.',
    'Không đi sâu vào phần cong || KHÔNG ĐI SÂU VÀO PHẦN CONG cuối phông: khu vực này yếu, dễ bể. Người làm hư hỏng phải chịu hoàn toàn trách nhiệm.',
    'Không dán, viết, vẽ || Không dán băng keo, viết, vẽ lên bề mặt phông.'], 'Cẩn thận'],
  ['Nội quy Studio', 'Tủ đồ cá nhân', [
    'Để chìa khóa lại tủ || Cất đồ dùng cá nhân vào tủ. Không lấy chìa khóa ra khỏi tủ, tránh làm mất hoặc thất lạc.',
    'Không để đồ qua đêm || Tự bảo quản tài sản có giá trị; không để đồ trong tủ qua đêm.']],
  ['Nội quy Studio', 'Thiết bị trong phòng', [
    'Remote để lại chỗ cũ || Remote, bộ điều khiển của phòng: dùng xong để lại đúng vị trí cũ.',
    'Loa chỉ dùng cho học tập || Loa chỉ phục vụ học tập, giảng dạy, không dùng việc cá nhân; dùng xong trả về vị trí cũ.',
    'Không mang ra ngoài, đổi chỗ || Thiết bị truyền thông, chân máy, đèn, vật dụng trong phòng: không mang ra ngoài, không tự ý đổi vị trí khi chưa được giảng viên/người phụ trách cho phép.',
    'Đồ mượn trả lại nơi mượn || Thiết bị mượn (không cố định trong phòng): học xong mang trả lại người phụ trách tại nơi đã mượn.',
    'Hỏng, mất: báo ngay || Phát hiện hư hỏng, mất mát: báo ngay cho người phụ trách, không tự ý sửa chữa.']],
  ['Nội quy Studio', 'Phông nền treo', [
    'Kéo nhẹ, không giật || Kéo phông nhẹ nhàng, vừa đủ dùng; không giật mạnh.',
    'Dùng xong cuộn lên || Dùng xong cuộn lên, trả về vị trí cũ.']],
  ['Nội quy Studio', 'Khu vực ghế ngồi', [
    'Không đứng lên ghế || Không đứng, giẫm lên ghế.',
    'Xếp ghế trước khi về || Trước khi ra về, xếp ghế ngay ngắn về vị trí cũ, không để lộn xộn.']],
  ['Nội quy Studio', 'Vệ sinh, trật tự và hình ảnh', [
    'Không đồ ăn có mùi, không xả rác || Không ăn uống đồ có mùi, không xả rác trong phòng.',
    'Không chạy nhảy, nói lớn || Không chạy nhảy, nói lớn tiếng, tránh ảnh hưởng các phòng ban bên dưới.',
    'Không vẽ, dán lên tường || Không vẽ, viết, dán bất kỳ vật gì lên tường.',
    'Không quay người khác khi chưa hỏi || Không quay, chụp, đăng tải hình ảnh người khác khi chưa được đồng ý.']],
  ['Nội quy Studio', 'An toàn điện và phòng cháy', [
    'Không tự câu nối điện || Không tự ý câu nối điện, cắm thiết bị công suất lớn; dây điện đi gọn, không vắt ngang lối đi.',
    'Không chạm điện khi tay ướt || Không chạm ổ điện, thiết bị khi tay ướt; không che phủ đèn đang bật.',
    'Không thuốc lá, lửa, khói || Không hút thuốc, không dùng lửa, khói hay mang chất dễ cháy vào phòng.',
    'Mở chân đèn vững, không leo trèo || Chân máy, đèn phải mở chân vững. Không leo trèo, không tự chỉnh khung đèn, ống treo phông trên trần.',
    'Không chắn cửa; cháy thì rời phòng, báo ngay || Không để đồ chắn cửa. Có sự cố điện, cháy: ngắt điện, rời phòng, báo ngay.'], 'An toàn'],
  ['Nội quy Studio', 'Chụp hình khi nhận và trả', [
    'Nhận phòng: chụp toàn cảnh || Khi nhận phòng: chụp toàn cảnh, phông vô cực (cả phần cong), phông nền treo, tủ đồ, bàn ghế, thiết bị. Hư hỏng có sẵn phải báo ngay trước khi sử dụng.',
    'Trả phòng: chụp lại các góc đó || Khi trả phòng: chụp lại đúng các góc đó sau khi đã dọn dẹp. Hư hỏng không báo khi nhận phòng sẽ tính cho lượt mượn đó.'], 'Mới'],
  ['Nội quy Studio', 'Xử lý vi phạm', [
    'Làm hỏng, làm mất: bồi thường 100% || Trường hợp vi phạm sẽ bị xử lý theo quy định của Khoa và Nhà trường. Làm hư hỏng, mất mát tài sản phải bồi thường 100% giá trị tài sản.']],
  ['Giảng viên phụ trách', 'Trước buổi học', [
    'Dùng đúng lịch, không giao chìa || Chỉ dùng phòng theo lịch đã đăng ký; không giao chìa, không để sinh viên ở lại một mình.',
    'Kiểm tra phòng, chụp chỗ hỏng || Nhận chìa, kiểm tra phông và thiết bị; hư hỏng có sẵn thì chụp ảnh, báo ngay.']],
  ['Giảng viên phụ trách', 'Trong buổi học', [
    'Nhắc nội quy, giám sát phông || Phổ biến nội quy; giám sát khi đưa bàn ghế, chân máy, đèn lên phông.',
    'Chịu trách nhiệm suốt buổi || Người đăng ký chịu trách nhiệm về phòng, thiết bị trong suốt buổi; hư hỏng không báo khi nhận phòng tính cho buổi đó.']],
  ['Giảng viên phụ trách', 'Cuối buổi', [
    'Dành 10 phút dọn phòng || Dành 10 phút cho lớp xếp ghế, cuộn phông, trả remote, loa, thiết bị mượn.',
    'Tắt điện, khóa cửa, trả chìa || Tắt đèn, quạt, máy lạnh; khóa cửa, trả chìa và nhắn tin báo người phụ trách.']]
];

// [câu hỏi, trả lời]
var HOI_DAP_DAU = [
  ['Vì sao phiếu của tôi phải chờ duyệt?', 'Phiếu cần quản lý duyệt khi mượn qua đêm, nhiều hơn {toiDaMon} thiết bị hoặc lâu hơn {toiDaNgay} ngày. Kết quả gửi qua email và hiện ở mục Lượt của tôi.'],
  ['Nhận và trả thiết bị ở đâu, giờ nào?', 'Tại {noiNhanTra}, từ {gioMo} đến {gioDong}, {ngayMo}.'],
  ['Muốn mượn thêm ngày thì gia hạn thế nào?', 'Mở mục Lượt của tôi, bấm Xin gia hạn ở phiếu đang mượn và chọn hạn mới. Gửi trước hạn trả. Hạn cũ vẫn áp dụng cho đến khi quản lý đồng ý.'],
  ['Trả trễ hạn thì sao?', 'Hệ thống gửi email nhắc. Sau {soNhacKhoa} lần nhắc mà chưa trả, quyền mượn thiết bị bị khóa. Muốn mở lại, trả thiết bị rồi liên hệ quản lý.'],
  ['Thiết bị bị hỏng hoặc mất thì làm gì?', 'Báo ngay bằng nút tròn đỏ có dấu chấm than ở góc phải màn hình hoặc liên hệ {lienHe}. Không tự sửa.'],
  ['Làm sao để đăng ký phim trường?', 'Mở mục Phim trường, bấm vào giờ trống trên lịch, ghi nội dung sử dụng, xác nhận đã đọc nội quy rồi gửi. Giờ còn trống được giữ ngay, email xác nhận gửi sau 10 đến 30 phút.'],
  ['Hủy lịch phim trường hoặc hủy phiếu thế nào?', 'Mở mục Lượt của tôi và bấm Hủy ở lượt cần hủy. Lịch phim trường hủy được trước giờ nhận phòng. Phiếu thiết bị hủy được trước giờ nhận máy.'],
  ['Không đăng nhập được thì làm sao?', 'Kiểm tra bạn đang chọn đúng tài khoản Google, thử tải lại trang hoặc mở bằng Chrome. Vẫn không được thì liên hệ {lienHe}.']
];
