import "../../styles/components/PageLoading.scss";

export const PageLoading = () => (
    <div className="page-loading" role="status" aria-label="페이지를 불러오는 중">
        <span className="page-loading__logo" aria-hidden="true" />
    </div>
);
