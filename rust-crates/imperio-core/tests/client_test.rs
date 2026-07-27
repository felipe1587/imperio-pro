use imperio_core::{ImperioClient, ImperioClientConfig};

#[tokio::test]
async fn test_client_send_request() {
    let config = ImperioClientConfig {
        endpoint: "http://localhost:8080".to_string(),
        api_key: Some("test-key".to_string()),
    };
    let client = ImperioClient::new(config);
    let res = client.send_request("hello").await.unwrap();
    assert_eq!(res, "Response for: hello");
}
