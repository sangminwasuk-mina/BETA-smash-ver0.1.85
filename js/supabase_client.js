const SUPABASE_URL = 'https://btdzzmxfovbfqifcalwo.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJ0ZHp6bXhmb3ZiZnFpZmNhbHdvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODIyMzI4NzEsImV4cCI6MjA5NzgwODg3MX0.q7fn7RBouE-lcEGzqIwALfjGHpfE95Jn138T1jNJnLI';

// Supabase 클라이언트 초기화
window.supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// 현재 로그인한 사용자 정보 (메모리 캐시)
window.currentUserData = null;

// 로그인 함수 (DB 테이블 기반 커스텀 인증)
window.doLogin = async function(email, password) {
    try {
        const { data, error } = await window.supabaseClient
            .from('users')
            .select('*')
            .eq('email', email)
            .eq('password', password)
            .single();

        if (error || !data) {
            alert('이메일이나 비밀번호가 일치하지 않습니다.');
            return false;
        }

        window.currentUserData = data;
        alert(`${data.nickname}님 환영합니다!`);
        return true;
    } catch (err) {
        console.error('로그인 에러:', err);
        alert('로그인 처리 중 오류가 발생했습니다.');
        return false;
    }
};

// 회원가입 함수
window.doRegister = async function(email, password, nickname) {
    try {
        // 중복 이메일 체크
        const { data: existingUser } = await window.supabaseClient
            .from('users')
            .select('id')
            .eq('email', email)
            .maybeSingle();

        if (existingUser) {
            alert('이미 존재하는 이메일입니다.');
            return false;
        }

        // 새 사용자 생성
        const { data, error } = await window.supabaseClient
            .from('users')
            .insert([{ email, password, nickname }])
            .select()
            .single();

        if (error) {
            console.error('회원가입 에러:', error);
            alert('회원가입에 실패했습니다.');
            return false;
        }

        alert('회원가입 성공! 이제 로그인해 주세요.');
        return true;
    } catch (err) {
        console.error('회원가입 에러:', err);
        alert('가입 처리 중 오류가 발생했습니다.');
        return false;
    }
};

// 로그아웃 함수
window.doLogout = async function() {
    window.currentUserData = null;
    alert('로그아웃 되었습니다.');
    return true;
};
