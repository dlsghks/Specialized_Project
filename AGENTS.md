# 스타일 파일 구성

- SCSS 파일은 모두 `src/styles` 아래에 둔다.
- 전역 스타일은 `src/styles/global.scss`, 페이지 전용 스타일은 `src/styles/pages/`, 재사용 컴포넌트 스타일은 `src/styles/components/`에 둔다.
- 한 기능에 스타일 파일이 여러 개 필요하면 해당 분류 아래에 기능명 폴더를 만든다. 페이지와 컴포넌트는 필요한 SCSS만 직접 가져온다.

# 페이지와 컴포넌트 구성

- 새 페이지와 관련 페이지는 `src/pages/<기능>` 아래에 둔다. 공개 URL과 역할은 `src/routes/AppRoutes.tsx`에서 관리한다.
- 페이지를 만들거나 수정할 때 `src/components/ui`와 기능별 컴포넌트를 먼저 확인한다. 여러 화면에서 같은 역할과 동작을 하는 UI는 재사용하고, 공통 구현이 없으면 디자인과 동작을 유지하며 분리한다.
- 라우트 페이지는 화면을 조합하고, 여러 기능에서 참조하는 데이터와 컴포넌트는 각각 `src/data`와 `src/components` 아래에 둔다.
- 파일을 옮길 때 정적 import와 동적 import를 함께 갱신한다. 기존 공개 URL과 쿼리 및 해시 링크를 유지한다.
